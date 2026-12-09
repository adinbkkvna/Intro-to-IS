# AI usage


## Tool
Only one AI tool was used in this project: **Claude** (by Anthropic). No other AI tools were used.

## What we used it for
| Area | What Claude did |
|---|---|
| Website code | Wrote the first versions of the backend (Express, PostgreSQL), the frontend pages, the database schema and the demo data script |
| Tests | Wrote the automated tests (backend, frontend, browser) and the test report script |
| Features | Helped build waiting list, points and badges, ratings, partial payment, search and filters, English and Russian |
| Documents | Helped draft the README, the documents in `docs/`, the diagrams and this file |
| Presentation | Helped structure the pre-defense slides and speaker notes |
| Study and Git help | Explained Git and deployment errors (for example a broken merge and failed Render deploys) and prepared study notes for the pre-defense questions; we answer the questions orally in our own words |

## What we checked or changed
- We ran all tests ourselves: 97 automated tests and 18 browser tests pass.
- We found and fixed a problem Claude helped us diagnose: files broken by manual edits (a missing `require`, a stray character in `security.js`, missing service files) made the site fail to start; we restored them and the tests passed again.
- Demo passwords were removed from the code. They are now set in `.env`, which is not in the repository.
- Facts about competitors and our survey numbers were checked against the sources listed in `docs/COMPETITORS_SWOT.md` and `docs/survey-results.md`; claims we could not verify were marked as such.
- Each team member reviewed and edited the parts they own (see `docs/GITHUB_ROLES.md`) and committed from their own GitHub account.

## Rules we followed
No passwords or API keys are in the repository. `.env` is in `.gitignore`.

## Per member
Each member adds a short section about their own part: what Claude helped with, and what you checked or changed yourself. Write only what is true.

### Aiman (olzhaib)
- Claude helped with: the admin API to edit and delete classes (`PATCH` and `DELETE /api/admin/sessions/:id`), the aim and objectives document, this file.
- I checked or changed: I tested the new endpoints manually: logged in as admin and edited a class; tried to delete a class with bookings and got a refusal; logged in as a member and was denied access (so regular member should not modify or delete sessions.). I read `src/routes/reviews.js` and `public/js/rating.js` and checked that a review is only accepted for classes the member attended.

### Adina (adinbkkvna)
- Claude helped with: the Edit and Delete buttons on the manage page, browser tests, fixing Git and Render deploy errors.
- I checked or changed: I tested  Edit and Delete in the browser: Edit fills the form, Delete asks for a second click, and a class with bookings is not deleted. I also restored the files that broke the Render deploy, checked my frontend tests and described in my report what each one does and ran "npm test" before pushing.

### Naima (naimagumar)


- **Claude helped with:** complex testing scenarios, debugging, authorization and access control, edge cases in admin edit and delete operations, and improving the structure of project documentation.
- **I checked or changed:** I worked on backend testing, reviewed and adapted AI suggestions to our project requirements, checked system functionality, verified test results, and refined the use-case diagram, competitor analysis, and SWOT analysis.

### Tomiris (02est)
- **Claude helped with:** creating the `seed/` folder and preparing demo data for the database, configuring the database connection in `src/config.js`, updating `.env.example` and `package.json`, and creating the ER diagram documentation. Claude also helped organize the database structure and prepare the project files.

- **I checked or changed:** I reviewed the files assigned to me, checked the database configuration and seed files, verified the Git settings and commit information, and synchronized my local repository with the latest version on GitHub. I also checked that the required files were included in the project and that the repository had no uncommitted changes.

### Aizere (Aizere21)
- Claude helped with: search for trainers and members, Russian texts for the new features, the README.
- I checked or changed: 

Implemented search functionality for members in the admin panel.
Implemented search functionality for trainers.
Updated filters.js to support searching and filtering.
Updated styles.css to improve the appearance of search elements.
Added Russian translations in i18n.js.
Updated browser tests in ui.e2e.js.
Updated README.md documentation.

I reviewed the changes and checked that the implemented functionality works as expected.
