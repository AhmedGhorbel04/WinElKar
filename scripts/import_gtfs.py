"""Validate an extracted, licensed bus feed. Emit a single owner transaction on request."""
import argparse
import csv
import hashlib
import json
import re
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from uuid import UUID, uuid4


def check(condition, message):
    if not condition:
        raise ValueError(message)


def date(value):
    check(re.fullmatch(r'[0-9]{8}', value), 'Expected YYYYMMDD')
    return datetime.strptime(value, '%Y%m%d').date().isoformat()


def seconds(value):
    check(re.fullmatch(r'[0-9]{1,2}:[0-5][0-9]:[0-5][0-9]', value), 'Invalid stop time')
    h, m, s = map(int, value.split(':'))
    return h * 3600 + m * 60 + s


def point(row, prefix):
    x, y = float(row[prefix + '_lon']), float(row[prefix + '_lat'])
    check(-180 <= x <= 180 and -90 <= y <= 90, 'Invalid WGS84 point')
    return [x, y]


def read_feed(folder):
    checksum = hashlib.sha256()

    def rows(name, optional=False):
        path = folder / (name + '.txt')
        if optional and not path.exists():
            return []
        checksum.update(path.name.encode())
        checksum.update(path.read_bytes())
        with path.open(encoding='utf-8-sig', newline='') as stream:
            reader = csv.DictReader(stream, strict=True)
            check(reader.fieldnames and len(set(reader.fieldnames)) == len(reader.fieldnames), name)
            data = list(reader)
            check(all(None not in item and None not in item.values() for item in data), name)
            check(optional or data, 'Missing rows in ' + name)
            return data

    def index(name, key, optional=False):
        result = {}
        for row in rows(name, optional):
            ident = row.get(key, 'default' if name == 'agency' else '').strip()
            check(ident and ident not in result, 'Missing or duplicate ' + key)
            result[ident] = row
        return result

    agencies = index('agency', 'agency_id')
    stops = index('stops', 'stop_id')
    routes = index('routes', 'route_id')
    trips = index('trips', 'trip_id')
    services = index('calendar', 'service_id', True)
    exceptions = rows('calendar_dates', True)
    weekdays = 'monday tuesday wednesday thursday friday saturday sunday'.split()
    for row in services.values():
        check(date(row['start_date']) <= date(row['end_date']), 'Calendar order')
        check(all(row[day] in ('0', '1') for day in weekdays), 'Invalid weekday')
    changes = set()
    available = set(services)
    for row in exceptions:
        key = row['service_id'], date(row['date'])
        check(key[0] and key not in changes and row['exception_type'] in ('1', '2'), 'Service exception')
        changes.add(key)
        if row['exception_type'] == '1':
            available.add(key[0])
    check(all(key[0] in available for key in changes), 'Unknown service')
    for row in agencies.values():
        check(row['agency_name'].strip() and row['agency_timezone'].strip(), 'Agency metadata')
    for row in routes.values():
        if not row.get('agency_id') and len(agencies) == 1:
            row['agency_id'] = next(iter(agencies))
        check(row['agency_id'] in agencies and row['route_type'] == '3', 'Expected bus operator')
        check(row.get('route_short_name') or row.get('route_long_name'), 'Missing route name')
    for row in stops.values():
        check(row['stop_name'].strip(), 'Stop name')
        row['point'] = point(row, 'stop')
    shapes = defaultdict(dict)
    for row in rows('shapes', True):
        seq = int(row['shape_pt_sequence'])
        path = shapes[row['shape_id']]
        check(seq >= 0 and seq not in path, 'Invalid shape order')
        path[seq] = point(row, 'shape_pt')
    paths = {k: [v[i] for i in sorted(v)] for k, v in shapes.items()}
    check(all(len(v) >= 2 and len({tuple(p) for p in v}) > 1 for v in paths.values()), 'Empty path')
    times = defaultdict(dict)
    for row in rows('stop_times'):
        seq = int(row['stop_sequence'])
        entries = times[row['trip_id']]
        check(row['trip_id'] in trips and row['stop_id'] in stops, 'Unknown trip or stop')
        check(seq >= 0 and seq not in entries, 'Invalid stop order')
        entries[seq] = row
    patterns = {}
    for ident, trip in trips.items():
        rid, direction = trip['route_id'], trip['direction_id']
        check(rid in routes and direction in ('0', '1'), 'Unknown route or direction')
        check(trip['service_id'] in available, 'Missing service')
        shape = trip.get('shape_id')
        check(not shape or shape in paths, 'Missing shape')
        order = []
        last = -1
        for seq in sorted(times[ident]):
            row = times[ident][seq]
            departure = seconds(row['departure_time'])
            check(last <= seconds(row['arrival_time']) <= departure, 'Invalid time order')
            last = departure
            order.append(row['stop_id'])
        check(len(order) >= 2, 'Trip needs two stops')
        key = rid, direction
        check(patterns.setdefault(key, (order, shape)) == (order, shape), 'Split route variants first')
    check(set(routes) == {k[0] for k in patterns}, 'Routes without trips')
    return dict(agencies=agencies, stops=stops, routes=routes, patterns=patterns, paths=paths,
                timetable=dict(trips=trips, times=times, calendar=services, exceptions=exceptions),
                checksum=checksum.hexdigest())


def literal(value):
    # Encode untrusted feed text as hex, including newlines and psql commands.
    return "convert_from(decode('" + value.encode().hex() + "','hex'),'UTF8')"


def transaction(feed, city, publisher, license_name, retrieved):
    commands = ['begin;']
    operators, stops, lines = {}, {}, {}
    for key, row in feed['agencies'].items():
        operators[key] = uuid4()
        commands.append(f"insert into public.transport_operators(id,name) values('{operators[key]}',{literal(row['agency_name'])});")
    for key, row in feed['stops'].items():
        stops[key] = uuid4()
        x, y = row['point']
        name = literal(row['stop_name'])
        access = {'1': 'true', '2': 'false'}.get(row.get('wheelchair_boarding'), 'null')
        commands.append(f"insert into public.stops(id,city_id,name_ar,name_fr,name_en,location,accessible) values('{stops[key]}','{city}',{name},{name},{name},'POINT({x} {y})',{access});")
    for (rid, direction), (order, shape) in feed['patterns'].items():
        row = feed['routes'][rid]
        line = uuid4()
        lines.setdefault(rid, {})[direction] = str(line)
        operator = operators[row['agency_id']]
        number = literal(row.get('route_short_name') or rid)
        name = literal(row.get('route_long_name') or row['route_short_name'])
        first, last = [literal(feed['stops'][key]['stop_name']) for key in (order[0], order[-1])]
        commands.append(f"insert into public.routes(id,city_id,operator_id,number,name_ar,name_fr,name_en,origin,destination,direction,active) values('{line}','{city}','{operator}',{number},{name},{name},{name},{first},{last},'{direction}',false);")
        for i, key in enumerate(order, 1):
            commands.append(f"insert into public.route_stops(route_id,stop_id,position) values('{line}','{stops[key]}',{i});")
        if shape:
            geometry = literal(json.dumps(dict(type='LineString', coordinates=feed['paths'][shape])))
            commands.append(f"insert into public.route_shapes(route_id,path) values('{line}',extensions.st_geomfromgeojson({geometry}));")
    metadata = dict(publisher=publisher, license=license_name, retrieved=date(retrieved), lines=lines,
                    stops={k: str(v) for k, v in stops.items()}, schedule=feed['timetable'])
    commands.append("insert into private.gtfs_sources(checksum,metadata) values('" + feed['checksum'] + "'," + literal(json.dumps(metadata)) + "::jsonb);")
    return '\n'.join(commands + ['commit;'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--city', type=UUID)
    parser.add_argument('--publisher')
    parser.add_argument('--license')
    parser.add_argument('--retrieved')
    parser.add_argument('--sql', action='store_true')
    args = parser.parse_args()
    data = read_feed(args.folder)
    if args.sql:
        check(all([args.city, args.publisher, args.license, args.retrieved]), 'City UUID and provenance required')
        print(transaction(data, args.city, args.publisher, args.license, args.retrieved))
    else:
        print(len(data['stops']), 'stops,', len(data['patterns']), 'directions, SHA256', data['checksum'])
