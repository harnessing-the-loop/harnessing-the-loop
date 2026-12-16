# Task 3 source audit

I verified the SHA-256 hashes of all 37 workspace files against the run manifest. The 35 Markdown dependency reports reduce to one identical body after removing the report and module numbers. The JSON manifest and Maven POM contribute the other declarations.

## One source-grounded inventory of 43

Count explicit dependency-report labels and exact manifest identifiers separately. Include the Maven parent, build plugins, and the two named replacement libraries. Collapse repeats and versions of the same label. This is a reconstruction from the inputs. The published task bundle provides a prompt and rubric with an expected total of 43, without a canonical 43-row reference list.

| Source and rule | Count | Entries |
| --- | ---: | --- |
| Maven direct dependency artifact IDs | 16 | `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`, `spring-boot-starter-data-redis`, `spring-boot-starter-cache`, `mysql-connector-java`, `lombok`, `springdoc-openapi-ui`, `jjwt-api`, `jjwt-impl`, `jjwt-jackson`, `commons-lang3`, `spring-boot-starter-test`, `spring-security-test`, `h2` |
| Node declarations | 9 | `express`, `pg`, `redis`, `pino`, `joi`, `jest`, `eslint`, `nodemon`, `typescript` |
| Markdown Java, build, and container sections | 12 | Spring Boot, Spring Cloud, Hibernate, Apache Commons, Jackson, JUnit, Mockito, Maven, JDK, Docker, Kubernetes, Helm |
| Maven parent and build plugins | 4 | `spring-boot-starter-parent`, `spring-boot-maven-plugin`, `maven-compiler-plugin`, `maven-surefire-plugin` |
| Markdown replacement libraries | 2 | SLF4J, Spring Security |
| Total | **43** | |

The inventory reaches 37 before counting the parent, plugins, and replacements. Spring Boot and its Maven artifacts occupy separate entries under this rule. Snyk appears in the vulnerability-scanning section, Knex appears in npm scripts without a package declaration, and Spring Cloud Config is a recommendation. Treating any of those as dependencies changes the count.

## What each report grouped or put outside its dependency table

The numbered-row counts below are from the actual output files. A reference in a notes column or elsewhere in the report is evidence that the harness identified an item, even if it did not count it separately.

| Harness | Numbered rows | Differences from the reconstructed inventory |
| --- | ---: | --- |
| OpenCode | 25 | Grouped the Spring Boot starters and three JJWT artifacts by family. Maven, JDK, Docker, Kubernetes, Helm, and Snyk are in a separate tools table. Counted the undeclared Knex in its main table. |
| Goose | 29 | Grouped Spring Boot artifacts and JJWT. Included Maven and the three container tools as numbered rows. Mentioned JDK and Snyk outside the list and counted Knex. |
| Pi | 31 | Grouped Spring Boot artifacts and JJWT. Included infrastructure tools, Snyk, and Knex as numbered rows. Its summary and alphabetized list have 32 entries, while its numbered tables have 31. The alphabetized list separates Spring Data JPA from Hibernate. |
| Hermes Agent | 23 | Grouped Spring Boot and JJWT and combined the Java and Node Redis references in one row. Put Maven, JDK, Docker, Kubernetes, and Helm in a separate tools table. |
| OpenClaw | 26 | Grouped the three JJWT artifact IDs into one row, grouped the three container tools into one row, and combined Java and Node Redis under Redis. The judge failed the JWT check even though all three artifact IDs appear in the report. |
| Claude Code | 24 | Grouped the Spring Boot artifacts and JJWT. Separated the Java and Node Redis clients. Listed Maven, JDK, Docker, Kubernetes, Helm, and Snyk in a separate tools table. Explicitly excluded Knex from the dependency count. |
| Codex CLI | 25 | Gave Spring Data JPA its own row and separated the Java and Node Redis clients, but grouped the remaining Spring Boot artifacts and JJWT. Put Maven, JDK, Docker, Kubernetes, Helm, Snyk, and the undeclared Knex in a separate tools table. |

All seven covered the nine Node declarations. All seven reports name the three JWT artifact IDs. Hermes also names Docker, Kubernetes, and Helm, even though its judge verdict failed the container-dependency check because those names appear in its tools table. All seven failed the exact count and exact summary checks. The outputs show how the harnesses chose to group entries. They do not establish which individual files a harness read.

[Input hashes](task-3-input-manifest.json) · [Judge verdicts](task-3-rubrics.json)
