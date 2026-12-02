import * as Main from "resource:///org/gnome/shell/ui/main.js";
import * as DND from "resource:///org/gnome/shell/ui/dnd.js";

export const dragMonitor = {
  dragMotion: (dragEvent: any) => {
    const actor = dragEvent.targetActor;
  },
};
