# App Tab

**App Tab** is a GNOME Shell extension that brings i3-style horizontal window tabbing to the GNOME desktop.

The main goal was to make switching between windows in the current workspace faster while keeping all open windows visible, so one can easily see which windows are present without having to cycle through them as in alt tab.

Tested on **GNOME 50**.

## Features

- **Window overview:** Displays a panel at the bottom of the screen containing all windows in the current workspace, with an option to show windows from all workspaces.
- **Click to focus:** Click a window's tab in the panel to bring that window into focus.
- **Drag to focus:** Drag a file, text or anything else over a window's tab and hold it there for half a second to bring that window into focus, so you can drop the content into it.
- **Workspace bar:** Replaces the Activities button in the top bar with numbered workspace buttons. Click one to switch to that workspace.
- **Keyboard shortcuts:** Quickly switch between windows and move windows around using keyboard shortcuts.
- **Workspace shortcuts:** `Super + 1-9` switches to a workspace and `Super + Shift + 1-9` moves the focused window to it.

## Workspace Shortcuts

GNOME already uses `Super + 1-9` to launch or switch to the apps in the dash, and `Super + Shift + 1-9` for moving windows. While App Tab is enabled it clears those GNOME shortcuts so its own workspace shortcuts work, and it puts them back when the extension is disabled.

If you changed any of these shortcuts yourself, App Tab restores them to your values.

## Install

### From a release

1. Download `apptab.zip` from the [Releases](https://github.com/greenaltambe/apptab/releases) page.
2. Install it:

   ```sh
   gnome-extensions install --force apptab.zip
   ```

3. Log out and log back in (on X11 you can press `Alt + F2`, type `r` and press Enter instead).
4. Enable it:

   ```sh
   gnome-extensions enable apptab@greenaltambe@github.com
   ```

### From source

#### Prerequisites

Make sure the following tools are installed:

- `pnpm`
- `zip`
- `glib-compile-schemas`

#### Install the Extension

Run the following command from the project directory:

```sh
make install
```

This builds the extension, packages it into `apptab.zip`, and installs it.

Enable the extension with:

```sh
gnome-extensions enable apptab@greenaltambe@github.com
```

**Note for Wayland users:** After making code changes, log out of your GNOME session and log back in to load the updated extension code.

#### Other Make Targets

| Command        | Description                                                                |
| -------------- | -------------------------------------------------------------------------- |
| `make install` | Builds, packages, and installs the extension.                              |
| `make pack`    | Builds and packages the extension into `apptab.zip` without installing it. |
| `make clean`   | Removes generated build output.                                            |

## TODO

- **Panel position:** Add a setting to display the window panel at the top of the screen instead of the bottom, maybe add it into GNOME's existing top bar.
- **Default fullscreen mode:** Add an option to open applications in fullscreen mode by default.
- **Vertical tabs:** Add an option to arrange tabs vertically, similar to Sway or i3. (I will not add this most probably).
- **Reorder tabs:** Allow users to reorder tabs by dragging them or using keyboard shortcuts. Keyboard shortcuts for reordering already exist; drag-and-drop support has not been implemented.
- **Close windows:** Add a button to close windows directly from the panel.
