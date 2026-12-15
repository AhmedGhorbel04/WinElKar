import tempfile
import unittest
from pathlib import Path
from uuid import uuid4
from import_gtfs import read_feed, transaction

FILES = {
    'agency': 'agency_name,agency_timezone\nDEMO,Africa/Tunis',
    'stops': "stop_id,stop_name,stop_lat,stop_lon\na,Park's Gate,34.74,10.76\nb,B,34.75,10.76",
    'routes': 'route_id,route_short_name,route_type\nr,D1,3',
    'trips': 'route_id,service_id,trip_id,shape_id,direction_id\nr,w,t,s,0',
    'stop_times': 'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nt,23:55:00,23:55:00,a,1\nt,24:01:00,24:02:00,b,2',
    'shapes': 'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\ns,34.74,10.76,1\ns,34.75,10.76,2',
    'calendar': 'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nw,1,1,1,1,1,0,0,20260101,20261231',
    'calendar_dates': 'service_id,date,exception_type\nw,20260501,2',
}


class ImportTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name)
        for name, body in FILES.items():
            (self.path / (name + '.txt')).write_text(body, encoding='utf8')

    def test_import(self):
        feed = read_feed(self.path)
        self.assertEqual(feed['patterns'][('r', '0')][0], ['a', 'b'])
        sql = transaction(feed, uuid4(), 'DEMO', 'synthetic', '20261215')
        self.assertNotIn("Park's Gate", sql)
        self.assertIn('false);', sql)
        self.assertTrue(sql.endswith('commit;'))

    def test_bad_input(self):
        for name, old, new in [('stops', '34.74', '91'), ('trips', ',w,', ',missing,'),
                               ('stop_times', '24:01', '22:00'), ('calendar_dates', '0501', '0230'),
                               ('shapes', '10.76,2', '10.76,1')]:
            path = self.path / (name + '.txt')
            path.write_text(FILES[name].replace(old, new), encoding='utf8')
            with self.assertRaises(ValueError):
                read_feed(self.path)
            path.write_text(FILES[name], encoding='utf8')
