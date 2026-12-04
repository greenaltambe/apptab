import Gio from "gi://Gio";
import * as Main from "resource:///org/gnome/shell/ui/main.js";
import St from "gi://St";
import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js";
import GObject from "gi://GObject";
import Meta from "gi://Meta";
import Shell from "gi://Shell";

export default class WorkspaceBar extends PanelMenu.Button {
  static {
    GObject.registerClass(this); // this is required to make the c - libs know that this exists
  }

  private _settings: Gio.Settings; // this part has access to the gnome settings, the settings instance is passed down to this class
  private uuid: string;
  private _box: St.BoxLayout; // this will be the box that will contain the workspace indicators

  constructor(settings: Gio.Settings, uuid: string) {
    super(0.5, "workspace-bar", true); // true = no popup menu
    this._settings = settings;
    this.uuid = uuid;
    this.trackHover = false;
    this.canFocus = false;
    this.reactive = false;

    // disable gnome workspace indicator
    const activities = Main.panel.statusArea.activities;
    if (activities) {
      activities.hide();
    }

    const workspaceManager = global.workspaceManager;
    const numWorkspaces = workspaceManager.n_workspaces;

    this._box = new St.BoxLayout();
    for (let i = 0; i < numWorkspaces; i++) {
      const workspaceIndicator = new WorkspaceIndicator(i);
      this._box.add_child(workspaceIndicator);
    }
    this.add_child(this._box);

    // Add the workspace bar to the top of the screen
    global.workspaceManager.connectObject(
      "active-workspace-changed",
      () => this._redrawWorkspaceIndicators(),
      "workspace-added",
      () => this._redrawWorkspaceIndicators(),
      "workspace-removed",
      () => this._redrawWorkspaceIndicators(),
      this,
    );

    // A new window can add a (dynamic) workspace, so rebuild the indicators
    global.display.connectObject(
      "window-created",
      () => this._redrawWorkspaceIndicators(),
      this,
    );

    Main.panel.addToStatusArea(this.uuid, this, 0, "left");

    for (let i = 0; i < 9; i++) {
      Main.wm.addKeybinding(
        `apptab-switch-to-workspace-${i + 1}`,
        this._settings,
        Meta.KeyBindingFlags.NONE,
        Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
        () => {
          this._switchToWorkspace(i);
        },
      );
    }

    for (let i = 0; i < 9; i++) {
      Main.wm.addKeybinding(
        `apptab-move-to-workspace-${i + 1}`,
        this._settings,
        Meta.KeyBindingFlags.NONE,
        Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
        () => this._moveToWorkspace(i),
      );
    }
  }

  private _moveToWorkspace(workspaceIndex: number) {
    const workspace =
      global.workspaceManager.get_workspace_by_index(workspaceIndex);
    const window = global.display.get_focus_window();
    if (window && workspace) {
      window.change_workspace(workspace);
      workspace.activate(global.get_current_time());
    }
  }

  private _switchToWorkspace(workspaceIndex: number) {
    const workspace =
      global.workspaceManager.get_workspace_by_index(workspaceIndex);
    if (
      global.workspaceManager.get_active_workspace_index() === workspaceIndex
    ) {
      // toggle the overview if the workspace is already active
      Main.overview.toggle();
    }

    if (workspace) {
      workspace.activate(global.get_current_time());
    }
  }

  private _redrawWorkspaceIndicators() {
    const workspaceManager = global.workspaceManager;
    const numWorkspaces = workspaceManager.n_workspaces;
    this._box.destroy_all_children();
    for (let i = 0; i < numWorkspaces; i++) {
      const workspaceIndicator = new WorkspaceIndicator(i);
      this._box.add_child(workspaceIndicator);
    }
  }

  override destroy(): void {
    // reenable gnome workspace indicator
    super.destroy();
    const activities = Main.panel.statusArea.activities;
    if (activities) {
      activities.show();
    }

    // Remove the KeyBindings
    for (let i = 0; i < 9; i++) {
      Main.wm.removeKeybinding(`apptab-switch-to-workspace-${i + 1}`);
    }

    for (let i = 0; i < 9; i++) {
      Main.wm.removeKeybinding(`apptab-move-to-workspace-${i + 1}`);
    }
  }
}

class WorkspaceIndicator extends St.Button {
  static {
    GObject.registerClass(this); // this is required to make the c - libs know that this exists
  }

  private _workspaceNumber: number;

  constructor(workspaceNumber: number) {
    super({
      name: "workspace-indicator",
      styleClass: "workspace-indicator",
      reactive: true, // this allows the button to be clicked
    });

    this._workspaceNumber = workspaceNumber;

    if (
      this._workspaceNumber ===
      global.workspaceManager.get_active_workspace_index()
    ) {
      this.checked = true;
    }

    if (
      this._workspaceNumber + 1 === global.workspaceManager.nWorkspaces &&
      this._workspaceNumber !=
        global.workspaceManager.get_active_workspace_index()
    ) {
      this.set_label(`+`);
    } else {
      this.set_label((this._workspaceNumber + 1).toString());
    }
  }

  override destroy(): void {
    super.destroy();
  }

  override vfunc_clicked(clicked_button: number): void {
    const workspace = global.workspaceManager.get_workspace_by_index(
      this._workspaceNumber,
    );
    if (
      global.workspaceManager.get_active_workspace_index() ===
      this._workspaceNumber
    ) {
      // toggle the overview if the workspace is already active
      Main.overview.toggle();
    }
    if (workspace) {
      workspace.activate(global.get_current_time());
    }
  }
}
