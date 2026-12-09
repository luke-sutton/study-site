---
level: 2
time: 2–3 weekends
stack: Swift, SwiftUI, SwiftData, Swift Charts
summary: An iOS app for tracking daily habits with streaks, reminders, charts and local persistence.
---
# SwiftUI Habit Tracker

> **Remember:** Native apps follow the same ideas as web apps — **state drives the UI**, keep models separate from views, persist data, test the logic — but with Swift's tools: SwiftUI, SwiftData and value types.

## Overview

An iPhone app where users create habits ("Read 20 minutes", "Drink water"), tick them off each day, see their current and best **streaks**, view a weekly chart, and get a daily reminder notification.

**User stories**

- As a user, I can add, edit and delete habits with a name, icon and colour.
- As a user, I can mark a habit as done today with one tap (and undo it).
- As a user, I can see my current streak and longest streak for each habit.
- As a user, I get a reminder at a time I choose.

## What you'll learn

- SwiftUI views, state and navigation — [SwiftUI Basics](/notes/swift/swiftui-basics)
- Structs, classes and protocols — [Classes & Objects](/notes/swift/classes-and-objects), [Protocols & Extensions](/notes/swift/protocols-and-extensions)
- Optionals and collections — [Optionals](/notes/swift/optionals), [Collections](/notes/swift/collections)
- Loops and dates for streak logic — [Loops](/notes/swift/loops)
- Async code for notifications — [Asynchronous Programming](/notes/swift/asynchronous-programming)

## Core features

- [ ] Habit list with today's completion status
- [ ] Add/edit habit sheet (name, SF Symbol icon, colour)
- [ ] Tap to complete / undo for today
- [ ] Current and longest streak per habit
- [ ] Detail screen with a calendar-style history
- [ ] Weekly completion chart (Swift Charts)
- [ ] Persistence with SwiftData
- [ ] Daily reminder via local notifications
- [ ] Unit tests for streak calculation

## Step-by-step plan

### Step 1 — Create the project

In Xcode: **New Project → iOS App**, Interface **SwiftUI**, Storage **SwiftData**. Run it in the simulator straight away.

### Step 2 — Model

```swift
import SwiftData

@Model
final class Habit {
    var name: String
    var icon: String
    var colorHex: String
    var createdAt: Date
    var completions: [Date] = []        // one entry per completed day (start of day)

    init(name: String, icon: String = "checkmark.circle", colorHex: String = "#7C5CFF") {
        self.name = name
        self.icon = icon
        self.colorHex = colorHex
        self.createdAt = .now
    }
}
```

### Step 3 — Streak logic as a pure function

```swift
func currentStreak(completions: [Date], today: Date = .now, calendar: Calendar = .current) -> Int {
    let days = Set(completions.map { calendar.startOfDay(for: $0) })
    var day = calendar.startOfDay(for: today)
    if !days.contains(day) {                       // not done today yet? count from yesterday
        day = calendar.date(byAdding: .day, value: -1, to: day)!
    }
    var streak = 0
    while days.contains(day) {
        streak += 1
        day = calendar.date(byAdding: .day, value: -1, to: day)!
    }
    return streak
}
```

Keeping it separate from views makes it easy to **unit test** with fixed dates.

### Step 4 — Views

`HabitListView` (`@Query` to load habits, `List` with swipe-to-delete), `HabitRow` (icon, name, streak, completion button), `HabitEditor` (a `.sheet` with a `Form`), `HabitDetailView` (history + chart). Use `NavigationStack` and `NavigationLink`.

### Step 5 — Charts

```swift
import Charts
Chart(lastSevenDays, id: \.date) { day in
    BarMark(x: .value("Day", day.date, unit: .day), y: .value("Done", day.count))
}
```

### Step 6 — Reminders

Request permission with `UNUserNotificationCenter.current().requestAuthorization(options:)` (async), then schedule a repeating `UNCalendarNotificationTrigger`. Handle the user saying no.

### Step 7 — Tests and polish

XCTest / Swift Testing for streaks (including across month boundaries). Add haptics on completion, empty states, Dynamic Type and VoiceOver labels.

## Tips & gotchas

> **Gotcha:** Dates are hard. Compare **days**, not timestamps — always normalise with `calendar.startOfDay(for:)`, and inject `today` and `calendar` into functions so tests are predictable.

> **Tip:** Use **previews** with sample data for every view; you'll iterate much faster than running the simulator each time.

- Keep business logic out of views — views should mostly read state and call functions.
- Test on a real device for notifications.

## Stretch goals

- Home Screen widget (WidgetKit) showing today's habits.
- iCloud sync with CloudKit.
- Weekly goals ("3 times a week") instead of daily habits.
- An Apple Watch companion.

## Show it off

- Talking points: SwiftUI state and data flow, SwiftData models, pure and tested streak logic, handling dates and permissions properly.
