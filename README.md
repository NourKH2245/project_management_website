# Project Planner

**PERT & CPM Scheduling Tool**: a one-page project management app that turns a list of activities into a schedule, a PERT network diagram, a GANTT chart and a RACI matrix.

Built with HTML5, CSS3, vanilla JavaScript and SVG. No frameworks, libraries, backend, database or internet connection.

**Live demo:** [website-link-on-vercel](https://project-management-planner.vercel.app/)

## Screenshots

| Activities | PERT diagram |
|---|---|
| ![Activities page](docs/screenshots/activity_page.png) | ![PERT network diagram](docs/screenshots/PERT_chart.png) |

| GANTT chart | RACI matrix |
|---|---|
| ![GANTT chart](docs/screenshots/GANTT_chart.png) | ![RACI matrix](docs/screenshots/RACI_matrix.png) |

## Features

- Add, edit and delete activities, with multiple predecessors
- Successors derived automatically; circular dependencies rejected
- PERT expected duration, standard deviation and variance
- CPM forward and backward passes, slack and multiple critical paths
- SVG PERT diagram with highlighted critical path
- GANTT chart with slack bars
- RACI matrix with editable roles and completeness checks
- Data saved in the browser's `localStorage` when available
- Responsive layout

## Getting started

1. Clone or download this repository.
2. Open `index.html` in a browser.
3. Click **Load example**, or add your own activities.

There is nothing to install or build.

## Project structure

```
.
├── index.html           Page structure, forms and containers
├── css/
│   └── style.css        Dashboard, tables and diagram styles
└── js/
    ├── activities.js    CRUD, validation, successors
    ├── calculations.js  PERT estimates and CPM
    ├── pert.js          SVG network diagram
    ├── gantt.js         GANTT chart
    ├── raci.js          RACI matrix
    └── app.js           Startup, navigation, rendering, saving
```

Scripts are classic (no ES modules) so the app works over `file://`. Keep the load order used in `index.html`.

## Calculations

| Value | Formula |
|---|---|
| Expected duration (TE) | (O + 4M + P) / 6 |
| Standard deviation | (P − O) / 6 |
| Variance | ((P − O) / 6)² |
| Earliest start (ES) | Largest EF of predecessors, or 0 |
| Earliest finish (EF) | ES + TE |
| Latest finish (LF) | Smallest LS of successors, or project duration |
| Latest start (LS) | LF − TE |
| Slack | LS − ES (critical when 0) |

## Example

| ID | Activity | O | M | P | Predecessors | TE | Slack |
|---|---|--:|--:|--:|---|--:|--:|
| A | Requirements Analysis | 2 | 4 | 6 | – | 4 | 0 |
| B | System Design | 3 | 5 | 7 | A | 5 | 0 |
| C | Database Design | 2 | 3 | 4 | A | 3 | 2 |
| D | Development | 5 | 8 | 11 | B, C | 8 | 0 |

Critical path: **A → B → D**. Project duration: **17 days**.

## Input rules

- Activity IDs are unique, up to 10 characters (letters, digits, `-`, `_`), and start with a letter or digit.
- Durations are positive, with O ≤ M ≤ P.
- An activity cannot depend on itself, directly or through others.

## RACI check

Each activity in the RACI matrix gets an **OK** or **Incomplete** badge. An activity is **OK** when:

1. It has **exactly one Accountable** (A).
2. It has **at least one Responsible** (R).

Notes:

- **A/R** counts as both Accountable and Responsible, so a single A/R is enough to pass.
- **C** (Consulted) and **I** (Informed) are not checked.
- Choosing a new Accountable removes the previous one, so an activity cannot end up with two.
- Incomplete activities are listed under the matrix with the reason: no Accountable, more than one Accountable, or no Responsible.

## Limitations

- Tested in Chromium only.
- Durations are plain days, without calendars, weekends or holidays.
- Very large networks may still have crossing arrows in the PERT diagram.
- No file import or export; data is kept in the browser's local storage.
