# Use-case diagram

Actors: **Student (member)**, **Manager (staff or admin)**. GitHub draws the diagram below by itself (Mermaid).

```mermaid
flowchart LR
  S([Student / member])
  M([Manager / staff, admin])

  subgraph System[Gym Booking System]
    UC1((Register and log in))
    UC2((See classes and free places))
    UC3((Search and filter classes))
    UC4((Book a class))
    UC5((Cancel a booking, free until 2 h before))
    UC6((Join the waiting list))
    UC7((Rate a class and trainer))
    UC8((Pay in full or in part, demo))
    UC9((See profile, history, points, badges))
    UC10((Switch language EN / RU))
    UC11((See report: fill rate, no-shows, unpaid))
    UC12((Create or cancel a class))
    UC13((Mark attended or no-show))
    UC14((See members by status and feedback))
  end

  S --- UC1
  S --- UC2
  S --- UC3
  S --- UC4
  S --- UC5
  S --- UC6
  S --- UC7
  S --- UC8
  S --- UC9
  S --- UC10
  M --- UC1
  M --- UC11
  M --- UC12
  M --- UC13
  M --- UC14
  UC4 -. extends: class is full .-> UC6
  UC7 -. includes: attended check .-> UC13
```

Rules: a student can rate only a class they attended (checked on the server); cancelling after the 2-hour limit is refused; only staff or admin can open the manager pages.
