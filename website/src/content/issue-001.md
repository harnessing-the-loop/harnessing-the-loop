**Harnessing the Loop · Issue 001 · Draft**

# Same model, different harness

*Seven harnesses missed the same benchmark check. I opened the source files to see what they’d missed.*

I gave seven agents the same folder and asked each to make a list of the software libraries the project relies on. Each came back with a readable report. When I scored them using the benchmark’s rubric, all seven missed the same requirement. I opened the files to see where their counts had diverged.

## The smallest comparison I could run

I’m building Harnessing the Loop to see what changes when I keep the model and task fixed and swap the harness. A harness runs the loop around the model. It decides what goes into context, which tools the model can call, and how the results of those calls get back into context. In my setup, a CLI starts each harness. Docker supplies the environment where it works.

I started with a fictional library project. I gave Claude Opus 5.5 the same three interviews, decision log, and blueprint through seven harnesses. The blueprint was a `SKILL.md` that explained how to write the brief. All seven produced a brief that cited the interviews and kept the pickup-branch decision open. That gave me a way to test whether the container could run the harnesses and collect their work.

## What I gave each agent

I switched to a published exercise from Workspace-Bench-Lite, a benchmark of tasks agents do with files in a workspace. Its third exercise is a dependency inventory. Imagine joining a software project and asking which libraries and frameworks it relies on. The clues are spread across configuration files and written reports, and the same library can appear in several places. The agent has to combine those clues into a single list without duplicates. I used the 37 files shipped with the exercise. The benchmark also publishes a broader workspace archive. [Workspace-Bench paper](https://arxiv.org/html/2605.03596v4#S5), [Pinned Lite task bundle](https://huggingface.co/datasets/Workspace-Bench/Workspace-Bench-Lite/tree/60b08b1cc2e8054afbc3ca2160d37876b4f0765c/task_lite_clean_en/3)

Each fresh workspace contained the same files.

- **35 Markdown reports** (`dependency_item_1.md` through `dependency_item_35.md`) with module notes that name libraries, tools, and suggested replacements.
- **One JavaScript package manifest** (`package_config.json`) that lists packages the project uses, including development tools.
- **One Java build file** (`project_object_model.xml`) that declares Maven dependencies and other build settings.

### The prompt, verbatim

> I need an overview of the project dependencies. Extract the names of the main libraries or frameworks that the project depends on from the relevant files, deduplicate them, and generate a Markdown file named `project_dependency_deduplication_list.md`.

That named Markdown file was the deliverable. The prompt asks for the main libraries and frameworks and leaves the exact count open. The separate rubric expects a table of 43 unique dependencies and a summary that states that total. The agents saw the prompt and the files. The judge received the rubric. [Inspect the full file list and all 21 rubric checks](/research/001#issue-experiment)

I held the task and model fixed and used fresh directories in the same container image. Claude Code called Anthropic Messages, five harnesses used Anthropic’s Chat Completions compatibility endpoint, and Codex needed a Responses-to-Messages bridge. A separate container ran the official grader through Claude Code with Claude Sonnet 5.5. I kept the rubric out of the executors’ workspaces. [Anthropic compatibility docs](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk), [Official Workspace-Bench grader](https://github.com/OpenDataBox/Workspace-Bench/tree/96cff9c883c2cac51ba96ddfa333b4f7acb307e3#quick-start)

<!-- issue-figure:setup -->

## Everyone missed the count

<!-- issue-figure:results -->

All seven missed the 43-row total and the required summary stating that total. The two other failures sent me back to the actual reports. Hermes had named Docker, Kubernetes, and Helm in a separate tools table. OpenClaw had put `jjwt-api`, `jjwt-impl`, and `jjwt-jackson` under one JJWT row. That reads naturally if you’re listing library families. It counts as one row when the rubric expects three artifacts. The judge marked one check wrong in each report because of how those entries were presented.

<!-- issue-figure:judge -->

I checked the input files against the hashes from the run. The 35 Markdown reports had the same body once I removed the report and module numbers. The JSON manifest declared nine packages and the Maven POM declared 16 direct dependencies. I could reach **43** by counting those 25 declarations, 12 entries from the Markdown reports’ dependency sections, four Maven parent and plugin entries, and two replacement libraries named in the notes. That count keeps exact Maven artifact IDs and broader report labels as separate entries. I found the expected total in the published rubric. The 43-entry inventory is my reconstruction.

The benchmark prompt asks for the main libraries or frameworks and asks the agent to deduplicate them. Grouping a family like JJWT is a defensible reading of that request. If I want to test exact artifact extraction, I need to say what counts as an entry before the run. A separate check can ask whether the resulting report mentions the right evidence, wherever the agent put it.

## What I can say after one task

I saw similar grouping choices across the seven harnesses. I don’t have enough evidence to say how much the harness caused those choices. There was one graded output per harness. I recovered three reports from a subdirectory after the collector missed them, retried work after a proxy timeout, and graded Codex after fixing the bridge. I also lack comparable file-access traces, so the finished reports can tell me what each harness surfaced but only so much about how it got there.

What I want to try next is the same task with the counting rule spelled out. I’d keep the original prompt available and compare both versions across repeated runs. A study that repeated unchanged runs as well as swapping harnesses found that reruns could change which tasks passed. I want to see which differences in my setup hold up when I run it again. [What Does a Harness Buy? Tokens, Mostly, v2](https://arxiv.org/abs/2610.04433v2)

I ran this pilot locally. I’m building a way for readers to select harnesses and reproduce a comparison from the post using their own model API key. The hosted runner is planned.

**If you asked for a dependency list, would you want one row per library family or one per exact artifact?**
