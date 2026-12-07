import Clutter from "gi://Clutter";
import GLib from "gi://GLib";
import Meta from "gi://Meta";
import * as Main from "resource:///org/gnome/shell/ui/main.js";
import * as DND from "resource:///org/gnome/shell/ui/dnd.js";
import WindowButton from "../ui/WindowButton.js";

const HOVER_ACTIVATE_DELAY_MS = 500;

// While something is being dragged, hovering a panel button for a moment
// activates its window, so the item can be dropped into it.
export class DragMonitor {
  private _hovered: WindowButton | null = null; // window that is currently being hovered over
  private _timeoutId = 0; // id of the timeout that will be used to activate the window after a delay
  private _signalIds: number[] = []; // signal ids for the drag-begin and drag-end signals, so we can disconnect them when the monitor is destroyed
  private _monitor = {
    dragMotion: (event: { targetActor: Clutter.Actor }) => {
      this._onHover(this._windowUnder(event.targetActor));
      return DND.DragMotionResult.CONTINUE;
    },
  };

  constructor() {
    const handler = Main.xdndHandler;
    this._signalIds = [
      handler.connect("drag-begin", () => DND.addDragMonitor(this._monitor)),
      handler.connect("drag-end", () => this._stop()),
    ];
  }

  destroy() {
    for (const id of this._signalIds) Main.xdndHandler.disconnect(id);
    this._signalIds = [];
    this._stop();
  }

  private _stop() {
    DND.removeDragMonitor(this._monitor);
    this._onHover(null);
  }

  // Walk up from the actor under the pointer to the WindowButton, if any
  private _windowUnder(actor: Clutter.Actor | null): WindowButton | null {
    while (actor && !(actor instanceof WindowButton))
      actor = actor.get_parent();
    return actor;
  }

  // Restart the timer only when the hovered window changes
  private _onHover(button: WindowButton | null) {
    if (button === null) return;

    this._hovered?.remove_style_pseudo_class("hover");
    if (this._timeoutId) GLib.source_remove(this._timeoutId);
    this._timeoutId = 0;

    this._hovered = button;
    if (!button) return;

    button.add_style_pseudo_class("hover");
    this._timeoutId = GLib.timeout_add(
      GLib.PRIORITY_DEFAULT,
      HOVER_ACTIVATE_DELAY_MS,
      () => {
        this._timeoutId = 0;
        button.window.activate(global.get_current_time());
        return GLib.SOURCE_REMOVE;
      },
    );
  }
}
