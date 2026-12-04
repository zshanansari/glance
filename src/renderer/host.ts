import type { UpdateStatus } from "../shared/updates";
import type { SystemRegion } from "../shared/region";
import type { DetectedDate } from "../shared/quick-add";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { AppSettings, CalendarInfo } from "../shared/settings";
import type { DismissedOccurrence, UpcomingEvent } from "../shared/events";

/** An empty version means the running build is current. */
export type UpdateOffer = { version: string; notes: string };

export type DesktopApi = {
  getSettings: () => Promise<AppSettings>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
  setTrayLabel: (
    title: string | null,
    iconDay: number | null,
    style: AppSettings["menuBarIcon"],
    image: number[] | null,
    description: string,
  ) => Promise<void>;
  beep: () => Promise<void>;
  getCalendarEvents: (startAt: number, endAt: number) => Promise<UpcomingEvent[]>;
  getDismissedEvents: () => Promise<DismissedOccurrence[]>;
  dismissUpcomingEvent: (id: string, endAt: number) => Promise<void>;
  listCalendars: () => Promise<CalendarInfo[]>;
  requestCalendarAccess: () => Promise<boolean>;
  getCalendarAccess: () => Promise<boolean>;
  requestRemindersAccess: () => Promise<boolean>;
  getRemindersAccess: () => Promise<boolean>;
  joinMeeting: (url: string) => Promise<void>;
  copyMeetingLink: (url: string) => Promise<void>;
  /** Names the meeting in the right-click menu's Join item; null takes it off. */
  setJoinMenu: (label: string | null) => Promise<void>;
  completeReminder: (id: string) => Promise<void>;
  undoCompletedReminder: (id: string) => Promise<void>;
  openInMaps: (place: string) => Promise<void>;
  detectDates: (text: string) => Promise<DetectedDate[]>;
  createEvent: (event: {
    title: string;
    startAt: number;
    endAt: number;
    allDay: boolean;
    location: string | null;
    url: string | null;
  }) => Promise<string>;
  undoCreatedEvent: (id: string) => Promise<void>;
  openGoogleEvent: (draft: {
    title: string;
    dates: string;
    location: string | null;
    guests: string[];
  }) => Promise<void>;
  openEvent: (id: string) => Promise<void>;
  checkForUpdates: () => Promise<UpdateOffer>;
  installUpdate: () => Promise<void>;
  /** The version a background check found and nobody has installed yet. */
  getUpdateAvailable: () => Promise<string | null>;
  getUpdateStatus: () => Promise<UpdateStatus>;
  getSystemRegion: () => Promise<SystemRegion>;
  onUpdateStatus: (listener: (status: UpdateStatus) => void) => () => void;
  onUpdateAvailable: (listener: (version: string | null) => void) => () => void;
  /** An install started from the menu bar failed; carries the reason. */
  onUpdateFailed: (listener: (message: string) => void) => () => void;
  openRepository: () => Promise<void>;
  openUrl: (url: string) => Promise<void>;
  onUpdateProgress: (
    listener: (progress: { downloaded: number; total: number | null }) => void,
  ) => () => void;
  hideCalendar: () => Promise<void>;
  showReminder: () => Promise<boolean>;
  hideReminder: () => Promise<void>;
  hideSettings: () => Promise<void>;
  getSidebarSize: () => Promise<"small" | "medium" | "large">;
  setReminderHeight: (height: number) => Promise<void>;
  setCalendarHeight: (height: number) => Promise<void>;
  getPopoverMaterial: () => Promise<string>;
  openSettings: () => Promise<void>;
  getAppVersion: () => Promise<string>;
  onSettingsChanged: (listener: (settings: AppSettings) => void) => () => void;
  suspendShortcuts: (suspended: boolean) => Promise<void>;
  onShortcutFailed: (
    listener: (failure: {
      setting: "toggleCalendarShortcut" | "joinMeetingShortcut" | "quickAddShortcut";
      chord: string;
    }) => void,
  ) => () => void;
  onCalendarShown: (listener: () => void) => () => void;
  onCalendarHidden: (listener: () => void) => () => void;
  onReminderHidden: (listener: () => void) => () => void;
  onClockTick: (listener: () => void) => () => void;
  onEventDismissed: (listener: () => void) => () => void;
  onJoinUpcomingRequested: (listener: () => void) => () => void;
  /** The quick-add chord was pressed; the host has shown the calendar. */
  onQuickAddRequested: (listener: () => void) => () => void;
};

function subscribe<T>(event: string, handler: (payload: T) => void): () => void {
  let unlisten: (() => void) | null = null;
  let cancelled = false;

  void listen<T>(event, (message) => handler(message.payload))
    .then((stop) => {
      if (cancelled) stop();
      else unlisten = stop;
    });

  return () => {
    cancelled = true;
    unlisten?.();
  };
}

export const api: DesktopApi = {
  getSettings: () => invoke<AppSettings>("get_settings"),
  updateSettings: (patch) => invoke<AppSettings>("update_settings", { patch }),
  setTrayLabel: (title, iconDay, style, image, description) =>
    invoke<void>("set_tray_label", { title, iconDay, style, image, description }),
  beep: () => invoke<void>("beep"),
  getCalendarEvents: (startAt, endAt) =>
    invoke<UpcomingEvent[]>("get_calendar_events", { startAt, endAt }),
  getDismissedEvents: () => invoke<DismissedOccurrence[]>("get_dismissed_events"),
  dismissUpcomingEvent: (id, endAt) =>
    invoke<void>("dismiss_upcoming_event", { id, endAt }),
  listCalendars: () => invoke<CalendarInfo[]>("list_calendars"),
  requestCalendarAccess: () => invoke<boolean>("request_calendar_access"),
  getCalendarAccess: () => invoke<boolean>("get_calendar_access"),
  requestRemindersAccess: () => invoke<boolean>("request_reminders_access"),
  getRemindersAccess: () => invoke<boolean>("get_reminders_access"),
  joinMeeting: (url) => invoke<void>("join_meeting", { url }),
  copyMeetingLink: (url) => invoke<void>("copy_meeting_link", { url }),
  setJoinMenu: (label) => invoke<void>("set_join_menu", { label }),
  completeReminder: (id) => invoke<void>("complete_reminder", { id }),
  undoCompletedReminder: (id) => invoke<void>("undo_completed_reminder", { id }),
  openInMaps: (place) => invoke<void>("open_in_maps", { place }),
  detectDates: (text) => invoke<DetectedDate[]>("detect_dates", { text }),
  createEvent: (event) => invoke<string>("create_event", { event }),
  undoCreatedEvent: (id) => invoke<void>("undo_created_event", { id }),
  openGoogleEvent: (draft) => invoke<void>("open_google_event", { draft }),
  openEvent: (id) => invoke<void>("open_event", { id }),
  checkForUpdates: () => invoke<UpdateOffer>("check_for_updates"),
  installUpdate: () => invoke<void>("install_update"),
  getUpdateAvailable: () => invoke<string | null>("update_available"),
  getUpdateStatus: () => invoke<UpdateStatus>("update_status"),
  getSystemRegion: () => invoke<SystemRegion>("system_region"),
  onUpdateStatus: (listener) => subscribe<UpdateStatus>("update-status", listener),
  onUpdateAvailable: (listener) => subscribe<string | null>("update-available", listener),
  onUpdateFailed: (listener) => subscribe<string>("update-failed", listener),
  openRepository: () => invoke<void>("open_repository"),
  openUrl: (url) => invoke<void>("open_link", { url }),
  onUpdateProgress: (listener) =>
    subscribe<{ downloaded: number; total: number | null }>(
      "update-progress",
      listener,
    ),
  hideCalendar: () => invoke<void>("hide_calendar"),
  showReminder: () => invoke<boolean>("show_reminder"),
  hideReminder: () => invoke<void>("hide_reminder"),
  hideSettings: () => invoke<void>("hide_settings"),
  getSidebarSize: () => invoke<"small" | "medium" | "large">("sidebar_size"),
  setReminderHeight: (height) => invoke<void>("set_reminder_height", { height }),
  setCalendarHeight: (height) => invoke<void>("set_calendar_height", { height }),
  getPopoverMaterial: () => invoke<string>("popover_material"),
  openSettings: () => invoke<void>("open_settings"),
  getAppVersion: () => invoke<string>("app_version"),
  onSettingsChanged: (listener) => subscribe<AppSettings>("settings-changed", listener),
  suspendShortcuts: (suspended) => invoke<void>("suspend_shortcuts", { suspended }),
  onShortcutFailed: (listener) => subscribe("shortcut-failed", listener),
  onCalendarShown: (listener) => subscribe<void>("calendar-shown", listener),
  onCalendarHidden: (listener) => subscribe<void>("calendar-hidden", listener),
  onReminderHidden: (listener) => subscribe<void>("reminder-hidden", listener),
  onClockTick: (listener) => subscribe<void>("clock-tick", listener),
  onEventDismissed: (listener) => subscribe<void>("event-dismissed", listener),
  onJoinUpcomingRequested: (listener) => subscribe<void>("join-upcoming", listener),
  onQuickAddRequested: (listener) => subscribe<void>("quick-add-requested", listener),
};

export function installTauriBridge(): DesktopApi {
  if (!isTauri()) {
    throw new Error("Tauri is unavailable; the window cannot reach its host.");
  }
  return api;
}
