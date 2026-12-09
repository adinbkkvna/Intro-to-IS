# ER diagram

Database: PostgreSQL. The full definition is in `db/schema.sql`. GitHub draws the diagram below by itself (Mermaid).

```mermaid
erDiagram
  membership_plans ||--o{ members : "has plan"
  membership_plans ||--o{ payments : "paid for"
  members ||--o{ payments : makes
  members ||--o{ bookings : books
  members ||--o{ waitlist : waits
  members ||--o{ notifications : receives
  members ||--o{ reviews : writes
  classes ||--o{ sessions : "is held as"
  trainers ||--o{ sessions : teaches
  rooms ||--o{ sessions : hosts
  sessions ||--o{ bookings : has
  sessions ||--o{ waitlist : has
  sessions ||--o{ reviews : "is rated by"
  trainers ||--o{ reviews : "is rated in"

  membership_plans { int plan_id PK  varchar name  numeric price  int duration_days }
  members { int member_id PK  varchar full_name  varchar email UK  varchar password_hash  varchar role  int plan_id FK  varchar status  date valid_until  boolean auto_renew }
  payments { int payment_id PK  int member_id FK  int plan_id FK  numeric amount  timestamp paid_at  varchar method  varchar status }
  classes { int class_id PK  varchar name  varchar level }
  trainers { int trainer_id PK  varchar full_name  varchar speciality  varchar bio }
  rooms { int room_id PK  varchar name UK  int capacity }
  sessions { int session_id PK  int class_id FK  int trainer_id FK  int room_id FK  timestamp start_time  timestamp end_time  int capacity  boolean is_cancelled }
  bookings { int booking_id PK  int member_id FK  int session_id FK  varchar status  timestamp booked_at  timestamp cancelled_at  varchar cancelled_by }
  waitlist { int waitlist_id PK  int member_id FK  int session_id FK  timestamp created_at }
  notifications { int notification_id PK  int member_id FK  varchar kind  varchar message  timestamp created_at  timestamp read_at }
  reviews { int review_id PK  int member_id FK  int session_id FK  int trainer_id FK  smallint rating  varchar comment  timestamp created_at }
```

Main rules in the database: one active booking per member and session; a class cannot be booked above its capacity; rating is 1 to 5, one review per member and class; the view `v_session_fill` gives the fill rate per class.
