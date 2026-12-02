import Gio from "gi://Gio";
import Clutter from "gi://Clutter";
import Meta from "gi://Meta";
import Shell from "gi://Shell";
import * as Main from "resource:///org/gnome/shell/ui/main.js";
import St from "gi://St";
import GObject from "gi://GObject";
import WindowButton from "./WindowButton.js";
import { DragMonitor } from "../utils/DragMonitor.js";

// This class will be the panel that will appear at the bottom or top of the screen
// TODO() : Add settings to control the panel position, right now it will be at the bottom of screen
export default class Panel extends St.BoxLayout {
  static {
    GObject.registerClass(this); // this is required to make the c - libs know that this exists
  }

  private _isAnimatingToVisible: boolean | null = null;
  private _settings: Gio.Settings; // this part has access to the gnome settings, the settings instance is passed down to this class
  private _dragMonitor = new DragMonitor();
  private _watched = new Set<Meta.Window>(); // windows we already listen to for "unmanaged"
  private _windows: (Meta.Window | null)[]; // this will be the list of windows that will be displayed in the panel

  // method that will be called when extension is disabled or removed
  override destroy(): void {
    this._dragMonitor.destroy();
    super.destroy();
    Main.wm.removeKeybinding("focus-next-window");
    Main.wm.removeKeybinding("focus-previous-window");
    Main.wm.removeKeybinding("move-position-to-left");
    Main.wm.removeKeybinding("move-position-to-right");

    Main.layoutManager.removeChrome(this); // remove thie panel from the gnome ui
  }

  constructor(settings: Gio.Settings) {
    super({
      name: "panel",
      styleClass: "panel",
      reactive: true,
    });
    this._settings = settings;
    this._windows = []; // windows currently present in the panel

    // Add the panel to the bottom of the screen
    Main.layoutManager.addChrome(this, {
      affectsStruts: true,// this allows the windows to not hide behind the panel
      trackFullscreen: true,
    });

    this._redrawPanel(); // draw the panel on the screen

    if (Main.layoutManager._startingUp) {
      Main.layoutManager.connectObject(
        "startup-complete",
        () => this._syncWithOverview(),
        this,
      );
    }
    this._syncWithOverview();

    // Hide it while the overview is open and show it again when it closes.
    // A gesture (3 finger swipe) may not emit "showing" the same way as the
    // // keyboard/hot corner, so also sync on "shown"/"hidden", which always fire.
    Main.overview.connectObject(
      "showing",
      () => this._setPanelVisible(false),
      "shown",
      () => this._setPanelVisible(false),
      "hiding",
      () => this._setPanelVisible(false),
      "hidden",
      () => this._syncWithOverview(),
      this,
    );

    Main.layoutManager.connectObject(
      "monitors-changed",
      () => this._redrawPanel(),
      this,
    );

    // Update the windows when a new window is created
    global.display.connectObject(
      "window-created",
      () => this._updateWindows(),
      "notify::focus-window",
      () => this._syncWithOverview(),
      "in-fullscreen-changed",
      () => this._syncWithOverview(),
      this,
    );

    global.workspaceManager.connectObject(
      "active-workspace-changed",
      () => this._updateWindows(),
      this,
    );

    // Update the focused window when keyboar window + j or window + k is pressed
    Main.wm.addKeybinding(
      "focus-next-window",
      this._settings,
      Meta.KeyBindingFlags.NONE,
      Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
      () => this._focusNextWindow(),
    );
    Main.wm.addKeybinding(
      "focus-previous-window",
      this._settings,
      Meta.KeyBindingFlags.NONE,
      Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
      () => this._focusPreviousWindow(),
    );

    // Change the winodw order with window + shift + j or window + shift + k
    Main.wm.addKeybinding(
      "move-position-to-left",
      this._settings,
      Meta.KeyBindingFlags.NONE,
      Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
      () => this._moveWindowPosition(-1),
    );
    Main.wm.addKeybinding(
      "move-position-to-right",
      this._settings,
      Meta.KeyBindingFlags.NONE,
      Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
      () => this._moveWindowPosition(1),
    );
  }

  private _setPanelVisible(visible: boolean): void {
    if (this._isAnimatingToVisible === visible) return;

    this._isAnimatingToVisible = visible;

    if (visible) {
      // Make the actor visible before fading in.
      this.show();
      this.opacity = 0;
      this.translationY = 8;
    }

    this.ease({
      opacity: visible ? 255 : 0,
      translationY: visible ? 0 : 8,
      duration: 180,
      mode: visible
        ? Clutter.AnimationMode.EASE_OUT_CUBIC
        : Clutter.AnimationMode.EASE_IN_CUBIC,
      onComplete: () => {
        if (this._isAnimatingToVisible !== visible) return;

        if (!visible) {
          this.hide();
          this.translationY = 0;
        }
      },
    });
  }

  private _moveWindowPosition(step: number) {
    const n = this._windows.length;
    if (n === 0) return;

    const current = this._windows.findIndex((w) => w?.has_focus());
    if (current < 0) return; // nothing focused

    const newIndex = Math.min(n - 1, Math.max(0, current + step));
    if (newIndex === current) return; // no change

    const window = this._windows[current];
    if (!window) return;

    // Remove the window from its current position
    this._windows.splice(current, 1);
    // Insert the window at the new position
    this._windows.splice(newIndex, 0, window);

    // Update the windows in the panel
    this._updateWindows();
  }

  // The panel is visible only when there is something to list and the overview is closed.
  // `overviewVisible` can be passed explicitly since during "hiding" the overview still reports visible.
  private _syncWithOverview(overviewVisible = Main.overview.visible) {
    const currentlyFocusedWindow = global.display.focusWindow;
    if (
      this._windows.length === 0 ||
      overviewVisible ||
      (currentlyFocusedWindow && currentlyFocusedWindow.is_fullscreen())
    )
      this._setPanelVisible(false);
    else this._setPanelVisible(true);
  }

  private _focusWindow(window: Meta.Window) {
    if (!window) return;
    window.activate(global.get_current_time());
  }

  // Move focus by `step` windows (1 = next, -1 = previous), clamped to the list.
  // The focused index is looked up on every call so it can never be stale.
  private _cycleFocus(step: number) {
    const n = this._windows.length;
    if (n === 0) return;

    const current = this._windows.findIndex((w) => w?.has_focus());
    // nothing focused (e.g. desktop): start from the first/last window
    // stop at the first/last window instead of wrapping around
    const index =
      current >= 0
        ? Math.min(n - 1, Math.max(0, current + step))
        : step > 0
          ? 0
          : n - 1;

    const target = this._windows[index];
    if (target) this._focusWindow(target);
  }

  private _focusNextWindow() {
    this._cycleFocus(1);
  }

  private _focusPreviousWindow() {
    this._cycleFocus(-1);
  }

  // This function draws the panel on the screen
  private _redrawPanel() {
    const m = Main.layoutManager.primaryMonitor; // check for the monitor
    if (!m) return;

    const panel_height = this._settings.get_int("panel-height");
    this.set_position(m.x, m.y + m.height - panel_height);
    this.set_size(m.width, panel_height);
    this._updateWindows();
  }

  private _updateWindows(closing?: Meta.Window) {
    this.destroy_all_children();

    // only real application windows, not the desktop, docks or popups
    let allWindows = [];

    // check for settings if to show all from all workspaces or only from current workspace
    if (this._settings.get_boolean("show-all-windows")) {
      // Show all windows from all workspaces
      allWindows = global.get_window_actors().map((actor) => actor.metaWindow);
    } else {
      // Show only windows from the current workspace
      allWindows = global
        .get_window_actors()
        .map((actor) => actor.metaWindow)
        .filter(
          (window) =>
            window?.get_workspace() ===
            global.workspaceManager.get_active_workspace(),
        );
    }

    const listedTypes = [
      Meta.WindowType.NORMAL,
      Meta.WindowType.DIALOG,
      Meta.WindowType.MODAL_DIALOG,
    ];
    const current = allWindows.filter(
      (w): w is Meta.Window =>
        !!w &&
        w !== closing &&
        listedTypes.includes(w.get_window_type()) &&
        !w.is_skip_taskbar(),
    );

    const kept = this._windows.filter(
      (w): w is Meta.Window => !!w && current.includes(w),
    );

    const added = current
      .filter((w) => !kept.includes(w))
      .sort((a, b) => a.get_stable_sequence() - b.get_stable_sequence());
    this._windows = [...kept, ...added];

    this._syncWithOverview();

    for (const window of this._windows) {
      if (!window || this._watched.has(window)) continue;
      this._watched.add(window);
      // "unmanaged" fires while the window is still in the actor list,
      // so tell _updateWindows to leave it out
      window.connectObject(
        "unmanaged",
        () => {
          this._watched.delete(window);
          this._updateWindows(window);
        },
        this,
      );
    }

    if (this._windows.length === 0) return;

    const width = Math.floor(this.get_width() / this._windows.length);
    for (const window of this._windows) {
      if (!window) continue;
      this.add_child(new WindowButton(window, width));
    }
  }
}
