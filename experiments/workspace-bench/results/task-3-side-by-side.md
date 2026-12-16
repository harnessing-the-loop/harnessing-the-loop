# Workspace-Bench-Lite task 3 · rubric comparison

Judge model: `claude-sonnet-5-5`. U means unverified.

| Check | opencode | goose | pi | hermes | openclaw | claude-code | codex |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Passed | 19 | 19 | 19 | 18 | 18 | 19 | 19 |
| Failed | 2 | 2 | 2 | 3 | 3 | 2 | 2 |
| Unverified | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1. Was the output file `project_dependency_deduplication_list.md` created? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 2. Does the table in the output file contain exactly 43 unique dependencies? | Fail | Fail | Fail | Fail | Fail | Fail | Fail |
| 3. Does the summary in the output file state `Total unique dependencies: **43**`? | Fail | Fail | Fail | Fail | Fail | Fail | Fail |
| 4. Does the output file include the Apache Commons dependency? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 5. Does the output file include the Spring Boot dependency? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 6. Does the output file include the Spring Security dependency? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 7. Does the output file include the Spring Cloud dependency? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 8. Does the output file include the three container-related dependencies Docker, Kubernetes, and Helm? | Pass | Pass | Pass | Fail | Pass | Pass | Pass |
| 9. Does the output file include the two ORM/JSON-processing libraries Hibernate and Jackson? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 10. Does the output file include the two testing framework dependencies JUnit and Mockito? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 11. Are all dependencies from `package_config.json` included in the output list: `express`, `pg`, `redis`, `pino`, and `joi`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 12. Are all development dependencies from `package_config.json` included in the output list: `jest`, `eslint`, `nodemon`, and `typescript`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 13. Was the `mysql-connector-java` dependency extracted from `project_object_model.xml`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 14. Was the `lombok` dependency extracted from `project_object_model.xml`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 15. Was the `commons-lang3` dependency extracted from `project_object_model.xml`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 16. Was the `h2` dependency extracted from `project_object_model.xml`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 17. Were the three JWT dependencies `jjwt-api`, `jjwt-impl`, and `jjwt-jackson` extracted from `project_object_model.xml`? | Pass | Pass | Pass | Pass | Fail | Pass | Pass |
| 18. Was the `springdoc-openapi-ui` dependency extracted from `project_object_model.xml`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 19. Does the output list avoid including the project artifactId `backend-service` itself? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 20. Does the output list avoid including non-dependency text such as `Frequency`, `Threshold`, or `Tool`? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 21. Does the output file present the dependency list in a Markdown table? | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
