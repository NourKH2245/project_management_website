<<<<<<< HEAD
# Project Planner

**PERT & CPM Scheduling Tool**: a one-page project management app that turns a list of activities into a schedule, a PERT network diagram, a GANTT chart and a RACI matrix.

Built with HTML5, CSS3, vanilla JavaScript and SVG. No frameworks, libraries, backend, database or internet connection.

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
- RACI: each activity should have exactly one Accountable and at least one Responsible.
=======
# project_management_website
>>>>>>> e92ea7b4e67f8e14859ba56f73c096bd7fd25e9016e3e049cc0b9aa3cdb5bdab
