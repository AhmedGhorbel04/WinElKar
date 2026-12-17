export function getLocation(precise = true): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext || !navigator.geolocation) return reject(new Error('gpsSecure'))
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err) => {
        if (err.code === 1) reject(new Error('gpsPermission'))
        else if (precise) getLocation(false).then(resolve, reject)
        else reject(new Error(err.code === 3 ? 'gpsTimeout' : 'gpsWeak'))
      },
      { enableHighAccuracy: precise, maximumAge: 0, timeout: precise ? 12000 : 8000 },
    )
  })
}
export function locationError(error: unknown) {
  const key = error instanceof Error ? error.message : ''
  return key === 'gpsPermission' || key === 'gpsSecure' || key === 'gpsTimeout' || key === 'gpsWeak'
    ? key
    : 'failed'
}
