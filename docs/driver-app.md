# Driver testing plan

Use a development build for background location. Validate foreground and background permissions separately on physical hardware. A simulated Android GPS path tests coordinates and network transitions, but cannot reproduce device power management. Check lock screen, app termination and permission revocation on both platforms.

Test only when stationary. Confirm that no fixes leave the phone before an authorized trip or after it ends. A signed iOS device build and distribution can require Apple developer provisioning. Do not purchase it for the prototype. See [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/) for platform constraints.
