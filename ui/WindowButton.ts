import GObject from "gi://GObject";
import Meta from "gi://Meta";
import St from "gi://St";
import Clutter from "gi://Clutter";
import Shell from "gi://Shell";
import Pango from "gi://Pango";

// This class will be the button that will be added to the panel for each window
export default class WindowButton extends St.Button {
  static {
    GObject.registerClass(this);
  }

  private _window: Meta.Window;
  private _container: St.BoxLayout;
  private _icon?: Clutter.Actor;

  constructor(window: Meta.Window, width: number) {
    super({
      styleClass: "panel-button", // Using the gnommes official classes for panel instead of me tyring to gues what color they use
      reactive: true,
      xExpand: true,
    });

    this._window = window;

    const container = new St.BoxLayout({
      styleClass: "app-tab-window-content",
      orientation: Clutter.Orientation.HORIZONTAL,
      yAlign: Clutter.ActorAlign.CENTER,
    });

    // its natural size and gets centered inside the tab
    this.set_width(width);
    container.xAlign = Clutter.ActorAlign.CENTER;
    container.xExpand = true;

    this._container = container;
    this._updateIcon();
    for (const prop of ["notify::wm-class", "notify::gtk-application-id"]) {
      this._window.connectObject(prop, () => this._updateIcon(), this);
    }
    Shell.WindowTracker.get_default().connectObject(
      "tracked-windows-changed",
      () => this._updateIcon(),
      this,
    );

    const label = new St.Label({
      text: this._window.get_title() ?? "",
      yAlign: Clutter.ActorAlign.CENTER,
    });
    // long titles shrink with "…" instead of overflowing the fixed-width
    label.clutterText.ellipsize = Pango.EllipsizeMode.END;
    // titles are often empty at creation time, so keep the label in sync
    this._window.connectObject(
      "notify::title",
      () => label.set_text(this._window.get_title() ?? ""),
      this,
    );

    container.add_child(label);

    this.set_child(container);
    this.connectObject(
      "clicked",
      () => {
        if (this._window) {
          this._window.activate(global.get_current_time());
        }
      },
      this,
    );

    // keep the checked state in sync with the window's focus state
    this._syncFocus();
    global.display.connectObject(
      "notify::focus-window",
      () => this._syncFocus(),
      this,
    );
  }

  private _updateIcon() {
    const app = Shell.WindowTracker.get_default().get_window_app(this._window);
    if (!app) return;

    this._icon?.destroy();
    this._icon = app.create_icon_texture(24);
    this._icon.set_y_align(Clutter.ActorAlign.CENTER);
    this._container.insert_child_at_index(this._icon, 0);
  }

  private _syncFocus() {
    // checked is the Shell's "selected" look for panel buttons
    this.checked = this._window.has_focus();
  }

  get window(): Meta.Window {
    return this._window;
  }
}
