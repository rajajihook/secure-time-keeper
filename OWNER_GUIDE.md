# Attendify | Owner’s guide

**Status on 19 December 2026** — Working web pilot with test accounts. The phone apps still need field testing before a staff rollout.

## What a working day looks like

An employee signs in and sees the company’s location setting before starting work. They take a selfie, review it and confirm. At the end of the shift, they take a second selfie and confirm checkout. Their history shows the times, duration and any location readings saved for that shift. A selfie provides a photo record. The software does not compare the face against an employee ID.

Employees cannot pause a shift. Closing the browser, losing the GPS signal or changing phone permissions can still interrupt location collection. A missing reading alone does not establish that an employee left work.

## What the owner can choose

An administrator or super administrator opens **Manage employees** and chooses a setting for each enrolled employee. Everyone uses the same attendance process.

| Employee setting | What the company receives | Fresh location request |
| --- | --- | --- |
| No location | Two selfies and attendance times | Disabled |
| Check-in and checkout only | Two selfies, times and the location at each event | Disabled |
| Throughout the shift | Both attendance locations and periodic readings during work | Available during that shift |

The manager sees the latest shift, the last reported coordinates, their estimated accuracy and the time recorded. **Check current location** asks the employee’s device for a new reading. The employee sees a notice. The screen shows whether the request is waiting, answered or unanswered. An unanswered request leaves the previous reading and its original time visible. Requests expire after one minute.

## Example of a periodic shift

For a 9:30 am start, the first scheduled reading can occur from 9:36 am until just before 9:40 am. If it happens at 9:39 am, the next one can happen from 9:45 am until just before 9:50 am. The company receives the first scheduled batch around 10:30 am if the device is online and running. If the employee checks out at 10:47 am, the app attempts to send the remaining readings then.

This is periodic sampling. It cannot show every movement or prove where someone was between readings.

## Decisions used in this version

- New employees start with location off. A manager’s changes apply at the next shift. The employee sees the setting before taking a selfie.
- Login and logout for attendance mean check-in and checkout. Opening an account does not start a shift. The app requires checkout before sign-out during a shift.
- Each ten-minute window starts from check-in. The six-minute minimum applies to scheduled readings, including the first one after check-in. Checkout and explicit manager requests are separate events.
- The existing nine-hour limit stays. An unfinished shift closes at that limit and shows a missing checkout. No photo or location is invented. Time on shift is elapsed time, without break deductions for new shifts.
- Periodic shifts use the original check-in device. The manager may require the mobile app at check-in. Test it on actual staff phones before enabling that option.
- Both administrator roles are limited to their assigned company. A system operator links accounts and assigns roles manually.
- Check-in and checkout need a connection. Once a periodic shift is running, scheduled readings can wait locally for a connection. Clearing browser data can erase them.

## Before a company-wide rollout

1. Test locked screens, background operation, low battery, restarts and poor coverage on actual Android and iOS devices. The web page needs to remain visible for reliable sampling. Fresh requests currently depend on the employee app being open and responsive.
2. Set up production hosting, account verification, backups, access reviews, employee notices and a policy for keeping and deleting selfies and location records. The local queue is encrypted, but a device owner can still clear or interfere with browser storage.
3. Add staff invitations, a recovery process for lost devices, corrections for missing checkouts, and manager review of historical shifts and photos.
4. Plan any desired map view, downloadable reports, payroll integration, facial matching and additional attendance policies separately.

## What has been checked

Automated tests covered permissions, company separation, time limits and duplicate uploads. A mobile-sized Chrome test with a simulated camera, GPS and clock covered all three settings, a manager request, a browser reload, disconnected collection, hourly upload and checkout. Physical phone behavior remains unverified.
