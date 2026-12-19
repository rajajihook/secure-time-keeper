# Attendify employee web app

Use Node with npm and Python 3.10+ with SQLite and scrypt. Run npm ci once for a new checkout. Start two terminals in the repository root.

```sh
npm run api
```

```sh
npm run dev -- --host localhost
```

Open http://localhost:8080/auth in Chrome and create a test account. The development server proxies /api to 127.0.0.1 port 8787. The database defaults to ~/.attendify/attendance.db. Set ATTENDIFY_DB to override it. Keep the database outside the web root and source tree.

## Assign company members

Create each test account in the web UI first. After verifying the account belongs to the intended person, run the following from the project directory against the same ATTENDIFY_DB as the API. Replace the sample addresses and company with your own test values.

```sh
python3 -m server.enroll employee@example.test "Sample Company" employee
python3 -m server.enroll manager@example.test "Sample Company" admin
python3 -m server.enroll owner@example.test "Sample Company" superadmin
```

Only unassigned accounts without open shifts can be linked. Reload the manager browser and open /team. Choose one of the three location modes. Use another browser profile for the employee and refresh the check-in page. Both admin roles stay within one company. Standalone accounts have location off.

## Phone testing

Serve dist over trusted HTTPS, proxy /api on the same origin to the Python service, and rewrite other missing paths to index.html for React Router. A plain HTTP LAN address will not work. Test Safari on iPhone and Chrome on Android. Check camera and GPS denial and retry, selfie retake, active shift across a reload, checkout, history, and sign-out. Use test identities and data.

For Capacitor builds, set VITE_API_ORIGIN to the trusted HTTPS server origin before npm run build, then run npx cap sync. The packaged app uses CapacitorHttp and the background geolocation plugin. Verify session cookies, camera, GPS permission, Android notifications, lock-screen behavior and watcher cleanup on both platforms. The mobile setup notes describe the original scaffolding. The app-only flag relies on a platform declaration from the client. It is not device attestation.

## Boundaries

- src/App.tsx composes authenticated routes. Pass independent authenticated routes into AttendanceRoutes here so the shift tracker stays mounted.
- src/features/auth owns the account query. src/features/attendance owns shift queries, mutations and routes. src/features/location owns scheduling, the encrypted IndexedDB queue and sync. src/features/team owns the manager view. Screens live in src/pages.
- src/platform/api.ts owns HTTP transport. src/platform/Selfie.tsx owns the browser media stream. src/lib/native.ts handles permissions, GPS and native capture.
- server/app.py handles HTTP and sessions. server/attendance.py owns shift rules and storage. server/team.py scopes management operations to verified company membership. server/enroll.py assigns roles from the local command line.
- New shifts have no pause action. Expired shifts close at the nine-hour limit on the next request, flagged by the absent checkout selfie. Missed GPS readings are never backfilled. Each ten-minute window has a random target with at least a six-minute gap. Pending batches are retried while the same account is open on the original device. The queue uses browser-managed keys, not hardware-backed device attestation.

## Checks

```sh
python3 -m unittest server.test_app
npx tsc -p tsconfig.app.json
npm run build
```

This is a development service. Before using real employee data, configure a production WSGI server, request throttling, verified enrollment, protected storage, backup and retention controls. SQLite holds photos and coordinates without application-level encryption. Selfies and GPS are user-supplied evidence. There is no face matching or location attestation.
