# Pactle Quotations — Role‑Based Quotation Management Dashboard

A modern **frontend-only** quotation dashboard that models a realistic “quote review” workflow with **role-based permissions**, **optimistic updates**, and a clean, easy-to-follow architecture.

This project is intentionally built without a backend so the focus stays on **frontend engineering + product UX patterns**.

---

## Overview (non-technical)

This app lets a team manage customer quotations:

- **Find** quotes quickly (search + status filter)
- **Review** quote details
- **Approve / Reject** pending quotes (Manager only)
- **Discuss** quotes via comments (Manager & Sales Rep)

Different roles see different actions so it feels like a real internal tool.

---

## What’s real vs mocked?

- **Mocked auth**: there’s no real password/identity system. You choose a role and “sign in”.
- **Mocked API**: data lives in memory and is served via async functions with delays to simulate a backend.
- **Real UX behavior**: permissions, routing, optimistic updates, validation, loading states, URL sync, and navigation guards are implemented like a production app.

---

## Core features

### Mock authentication + roles

- Login at `/login` by entering an email + selecting a role.
- Auth state persists in `localStorage` (`pactle_auth`).
- A role switcher in the top nav lets you test behavior quickly.

Roles:

- **Manager**: can edit, approve/reject, comment, and reply.
- **Sales Rep**: can comment (read-only for editing/approval).
- **Viewer**: read-only (can view comments but cannot post).

### Quotations list

- Search by **client name** or **quotation ID** (debounced).
- Filter by status: **Pending / Approved / Rejected**.
- Pagination (10 per page).
- Filters and pagination are synced to the URL query string (bookmark/share friendly).
- Scroll position is preserved per filter/page state.

### Quotation detail

- Editable fields (Manager only) with inline validation.
- **Unsaved changes guard** prevents accidental navigation loss.
- Status updates (Approve/Reject) for pending quotations (Manager only).

### Comments & threaded replies

- Comments load per quotation (simulated async fetch).
- Posting a comment or reply uses **optimistic UI** (immediate feedback) with rollback on failure.
- Replies are rendered in a threaded view.

---

## Permissions summary

| Action | Manager | Sales Rep | Viewer |
|---|:---:|:---:|:---:|
| View quotations | ✓ | ✓ | ✓ |
| Edit client + amount | ✓ |  |  |
| Approve / Reject | ✓ |  |  |
| Post comment | ✓ | ✓ |  |
| Post reply | ✓ |  |  |
| View comments | ✓ | ✓ | ✓ |

Permissions live in `src/lib/permissions.ts`.

---

## Tech stack

- **Next.js 16** (App Router)
- **React 19** + **TypeScript**
- **TailwindCSS**
- **shadcn/ui** (Radix primitives)

---

## How it works (developer view)

### Data flow

The app follows a predictable pattern:

```
Mock data → Store (in-memory) → UI components
```

- Mock data starts in `src/lib/mockData.ts`
- The store in `src/store/quotationsStore.ts` simulates:
  - `GET /quotations`
  - `PATCH /quotations/:id` (fields + status)
  - `GET /quotations/:id/comments`
  - `POST /quotations/:id/comments`
  - `POST /comments/:id/replies`
- UI subscribes to store updates via lightweight listeners (no external state library).

### Optimistic updates (with rollback)

Mutations update the UI immediately, then wait on a simulated network delay.
If the “API call” fails, the previous state is restored.

You can see this pattern in:

- `updateQuotationStatus(...)` in `src/store/quotationsStore.ts`
- `updateQuotation(...)` in `src/store/quotationsStore.ts`
- `createComment(...)` / `createReply(...)` in `src/store/quotationsStore.ts`

### Routing

- `/login` — mock sign-in
- `/quotations` — list view (search/filter/pagination)
- `/quotations/[id]` — detail view + comments

---

## Project structure

```
app/
├── layout.tsx              # Root layout
├── page.tsx                # Redirect / entry
├── login/
│   └── page.tsx            # Mock login
└── quotations/
    ├── page.tsx            # Quotations list
    └── [id]/
        └── page.tsx        # Quotation detail

src/
├── components/
│   └── TopNav.tsx          # Role switcher + user menu
├── context/
│   └── AuthContext.tsx     # Auth state + localStorage persistence
├── hooks/
│   └── useDebouncedValue.ts
├── lib/
│   ├── mockData.ts         # Seed data (quotations + comments + mock user)
│   └── permissions.ts      # Role permissions + labels + badge styles
├── store/
│   └── quotationsStore.ts  # Mock API + in-memory store + optimistic updates
└── types/
    └── index.ts            # TypeScript models
```

---

## Getting started

Install dependencies:

```bash
npm install
```

Run the dev server:

```bash
npm run dev
```

Open:

`http://localhost:3000`

---

## Demo usage (quick)

1. Go to `/login`
2. Enter any email
3. Select a role (Manager / Sales Rep / Viewer)
4. Sign in
5. Use the top-right role switcher to see permission differences instantly

---

## Performance & UX notes

- Debounced search for smoother filtering
- Memoized filtering of the quotations list
- Loading, empty, and error states across list/detail/comments
- URL-synced filters/pagination + scroll restoration

---

## Trade-offs / limitations (intentional)

- No real backend or database (mock store + delays)
- Data resets on full page refresh
- Simplified validation and error handling (assignment scope)
- No real-time collaboration or multi-user sync

---

## Future improvements

- Replace mock store with real API calls
- Real authentication (sessions/JWT)
- Advanced filters & sorting
- Export (CSV/PDF) and audit history
- Notifications / activity feed

---

## License

Demo project created for frontend assignment evaluation.
