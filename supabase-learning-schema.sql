create table if not exists public.learning_lessons (
  slug text primary key,
  course text not null check (course in ('python', 'sql')),
  module_number smallint not null check (module_number > 0),
  title text not null,
  summary text not null,
  lesson_notes text not null,
  example_code text not null,
  practice_prompt text not null,
  created_at timestamptz not null default now(),
  constraint learning_lessons_course_module_unique unique (course, module_number)
);

alter table public.learning_lessons enable row level security;
revoke all on table public.learning_lessons from anon, authenticated;
grant select on table public.learning_lessons to authenticated;

drop policy if exists "Signed-in students can read lessons"
  on public.learning_lessons;
create policy "Signed-in students can read lessons"
  on public.learning_lessons
  for select
  to authenticated
  using ((select auth.uid()) is not null);

insert into public.learning_lessons (
  slug, course, module_number, title, summary, lesson_notes, example_code, practice_prompt
)
values
(
  'python-getting-started', 'python', 1, 'Getting started',
  'Use print() to display a message in the output.',
  'Python runs instructions from top to bottom. Text is written inside quotation marks, and print() displays it.',
  $code$print("Hello, future coder!")$code$,
  'Change the message and run the program again. Add a second print() line.'
),
(
  'python-values-variables', 'python', 2, 'Values & variables',
  'Give values names so you can use them again.',
  'Strings store text, integers store whole numbers, and booleans store True or False. The equals sign assigns a value to a variable.',
  $code$name = "Sam"
lessons_completed = 2
is_learning = True

print(name)
print(lessons_completed)
print(is_learning)$code$,
  'Add a country variable and print a sentence that includes the name and country.'
),
(
  'python-decisions', 'python', 3, 'Decisions in code',
  'Use if and else to choose which instructions run.',
  'A condition is an expression that is True or False. Indent the instructions that belong to each branch.',
  $code$score = 82

if score >= 50:
    print("You passed!")
else:
    print("Keep practicing.")$code$,
  'Try scores below and above 50. Add an elif branch that prints "Great work!" for scores of 90 or more.'
),
(
  'python-loops', 'python', 4, 'Repeating with loops',
  'Use a for loop when you want to repeat an action for each value.',
  'range(1, 6) produces the numbers 1 through 5. The end value is not included.',
  $code$for number in range(1, 6):
    print(number)$code$,
  'Print the five times table from 5 to 50. Try changing the range.'
),
(
  'python-collections', 'python', 5, 'Collections of data',
  'Lists keep ordered values; dictionaries connect keys to values.',
  'Use square brackets to make a list and curly braces to make a dictionary. A dictionary value can itself be a list.',
  $code$student = {
    "name": "Sam",
    "scores": [88, 92, 85]
}

print(student["name"])
print(student["scores"][0])$code$,
  'Add a subject to the dictionary and print the second score.'
),
(
  'python-functions-debugging', 'python', 6, 'Functions & debugging',
  'Wrap a reusable task in a function and return its result.',
  'A function starts with def. Parameters receive values, and return sends a result back to the caller.',
  $code$def average(first, second):
    return (first + second) / 2

result = average(80, 90)
print(result)$code$,
  'Call the function with two different scores. If your result looks wrong, check the parentheses and the values passed in.'
),
(
  'python-mini-project', 'python', 7, 'Build a mini quiz',
  'Combine lists, loops, input, and conditions in a short quiz.',
  'This mini project asks two questions, checks each answer, and keeps a score. input() pauses so the learner can type an answer.',
  $code$questions = [
    ("Which language are you learning? ", "python"),
    ("What keyword starts a function? ", "def")
]
score = 0

for prompt, expected in questions:
    answer = input(prompt).strip().lower()
    if answer == expected:
        score += 1

print(f"You scored {score} out of {len(questions)}")$code$,
  'Add another question and update the expected answer. Try a deliberately wrong answer to test the score.'
),
(
  'sql-databases-tables', 'sql', 1, 'Databases & tables',
  'Create a small table, add a row, and read it back.',
  'A table has named columns and rows of records. This example creates a books table, inserts one row, and selects its data.',
  $code$CREATE TABLE books (
  title TEXT,
  year INTEGER
);

INSERT INTO books (title, year)
VALUES ('Dune', 1965);

SELECT title, year
FROM books;$code$,
  'Insert another book and run the SELECT query again.'
),
(
  'sql-first-queries', 'sql', 2, 'Your first queries',
  'SELECT names the columns to return; FROM names the table.',
  'Run the full example in the practice tool. Try selecting just one column, then select both columns.',
  $code$CREATE TABLE learners (
  name TEXT,
  course TEXT
);

INSERT INTO learners VALUES
  ('Ari', 'Python'),
  ('Jo', 'SQL');

SELECT name, course
FROM learners;$code$,
  'Change the query to return only course. Then add a third learner.'
),
(
  'sql-filter-sort', 'sql', 3, 'Filter & sort results',
  'Use WHERE to filter rows and ORDER BY to sort them.',
  'The comparison operator >= keeps scores of 80 or more. DESC sorts from largest to smallest.',
  $code$WITH students(name, score) AS (
  VALUES ('Mia', 91), ('Ari', 76), ('Jo', 84)
)
SELECT name, score
FROM students
WHERE score >= 80
ORDER BY score DESC;$code$,
  'Change the condition to show scores under 90. Then sort in ascending order.'
),
(
  'sql-summarize', 'sql', 4, 'Summarize information',
  'Aggregate functions calculate summaries across rows.',
  'GROUP BY creates one result row per category. COUNT counts rows and AVG calculates the average amount.',
  $code$WITH orders(category, amount) AS (
  VALUES ('books', 12), ('books', 8), ('games', 30)
)
SELECT category, COUNT(*) AS order_count, AVG(amount) AS average_amount
FROM orders
GROUP BY category;$code$,
  'Add another order and compare how the count and average change.'
),
(
  'sql-connect-tables', 'sql', 5, 'Connect related tables',
  'An INNER JOIN combines rows with matching key values.',
  'The student_id column connects each enrollment to one student. The ON clause states which values must match.',
  $code$WITH students(id, name) AS (
  VALUES (1, 'Mia'), (2, 'Ari')
),
enrollments(student_id, course) AS (
  VALUES (1, 'Python'), (2, 'SQL')
)
SELECT students.name, enrollments.course
FROM students
INNER JOIN enrollments
  ON students.id = enrollments.student_id;$code$,
  'Add one student and enrollment row with a new matching id.'
),
(
  'sql-practice-dataset', 'sql', 6, 'Practice with a dataset',
  'Use a small dataset to answer questions with filters and summaries.',
  'This example combines filtering, sorting, and aggregation. Read the result and explain what the total represents.',
  $code$WITH scores(student, subject, points) AS (
  VALUES
    ('Mia', 'Python', 91),
    ('Ari', 'Python', 76),
    ('Jo', 'SQL', 84)
)
SELECT subject, COUNT(*) AS learners, AVG(points) AS average_points
FROM scores
WHERE points >= 80
GROUP BY subject
ORDER BY average_points DESC;$code$,
  'Change the score filter and describe how the result changes. Try grouping by student instead.'
)
on conflict (slug) do update set
  course = excluded.course,
  module_number = excluded.module_number,
  title = excluded.title,
  summary = excluded.summary,
  lesson_notes = excluded.lesson_notes,
  example_code = excluded.example_code,
  practice_prompt = excluded.practice_prompt;
