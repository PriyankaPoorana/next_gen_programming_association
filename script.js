const config = window.NGPA_SUPABASE_CONFIG || {};
const configured =
  typeof config.url === "string" &&
  config.url.startsWith("https://") &&
  typeof config.publishableKey === "string" &&
  config.publishableKey.length > 0 &&
  !config.publishableKey.includes("YOUR_");
const supabaseUrl = configured ? config.url.replace(/\/+$/, "") : "";
const sessionStorageKey = "ngpa-auth-session";

const signupForm = document.querySelector("#signup-form");
const loginForm = document.querySelector("#login-form");
const statusElement = document.querySelector("[data-auth-status]");

function setStatus(message, kind) {
  if (!statusElement) return;
  statusElement.textContent = message;
  statusElement.dataset.kind = kind;
}

function showConfigurationStatus() {
  if (!configured && statusElement) {
    setStatus(
      "Supabase is not configured yet. No information has been sent or stored. Complete the setup instructions before using this form.",
      "error"
    );
  }
}

async function requestSupabase(path, options) {
  const headers = {
    apikey: config.publishableKey,
    "Content-Type": "application/json"
  };
  if (options && options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  const response = await fetch(`${supabaseUrl}${path}`, {
    method: (options && options.method) || "GET",
    headers,
    body: options && options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Supabase returned an unreadable response (${response.status}).`);
    }
  }

  if (!response.ok) {
    const message =
      data && (data.msg || data.message || data.error_description || data.error);
    throw new Error(message || `Supabase returned HTTP ${response.status}.`);
  }
  return data;
}

function persistSession(session) {
  if (!session || !session.access_token || !session.refresh_token) {
    throw new Error("Supabase did not return a complete login session.");
  }
  const expiresIn = Number(session.expires_in) || 3600;
  localStorage.setItem(
    sessionStorageKey,
    JSON.stringify({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: Number(session.expires_at) || Math.floor(Date.now() / 1000) + expiresIn,
      user: session.user || null
    })
  );
}

async function getValidSession() {
  const saved = localStorage.getItem(sessionStorageKey);
  if (!saved) return null;

  const session = JSON.parse(saved);
  if (!session.refresh_token) {
    throw new Error("The saved login session is incomplete. Please log in again.");
  }

  if (session.expires_at > Math.floor(Date.now() / 1000) + 60) {
    return session;
  }

  const refreshed = await requestSupabase(
    "/auth/v1/token?grant_type=refresh_token",
    {
      method: "POST",
      body: { refresh_token: session.refresh_token }
    }
  );
  persistSession(refreshed);
  return JSON.parse(localStorage.getItem(sessionStorageKey));
}

function setConditionalField(container, input, visible) {
  container.hidden = !visible;
  input.required = visible;
  if (!visible) input.value = "";
}

if (signupForm) {
  const password = signupForm.elements.password;
  const passwordConfirmation = signupForm.elements.password_confirmation;
  const ageInput = signupForm.elements.age;
  const guardianBlock = document.querySelector("#guardian-consent-block");
  const guardianConsent = signupForm.elements.guardian_consent;
  const statusSelect = signupForm.elements.student_status;
  const schoolFields = document.querySelector("#school-fields");
  const collegeFields = document.querySelector("#college-fields");
  const occupationFields = document.querySelector("#occupation-fields");
  const schoolStandard = signupForm.elements.school_standard;
  const collegeYear = signupForm.elements.college_year;
  const occupation = signupForm.elements.occupation;
  const languageOptions = Array.from(
    signupForm.querySelectorAll('input[name="programming_languages"]')
  );
  const otherLanguageCheckbox = document.querySelector("#language-other");
  const otherLanguageField = document.querySelector("#other-language-field");
  const otherLanguage = signupForm.elements.other_language;
  const submitButton = signupForm.querySelector('button[type="submit"]');

  function updatePasswordValidity() {
    passwordConfirmation.setCustomValidity(
      passwordConfirmation.value &&
        passwordConfirmation.value !== password.value
        ? "The passwords do not match."
        : ""
    );
  }

  function updateStudentStatusFields() {
    setConditionalField(
      schoolFields,
      schoolStandard,
      statusSelect.value === "school"
    );
    setConditionalField(
      collegeFields,
      collegeYear,
      statusSelect.value === "college"
    );
    setConditionalField(
      occupationFields,
      occupation,
      statusSelect.value === "working" || statusSelect.value === "other"
    );
  }

  function updateAgeConsent() {
    const under18 = ageInput.value !== "" && ageInput.valueAsNumber < 18;
    guardianBlock.hidden = !under18;
    guardianConsent.required = under18;
    if (!under18) guardianConsent.checked = false;
  }

  function updateLanguageValidity() {
    const hasSelection = languageOptions.some((option) => option.checked);
    for (const option of languageOptions) {
      option.setCustomValidity(
        hasSelection ? "" : "Choose at least one programming language."
      );
    }
    setConditionalField(
      otherLanguageField,
      otherLanguage,
      otherLanguageCheckbox.checked
    );
  }

  password.addEventListener("input", updatePasswordValidity);
  passwordConfirmation.addEventListener("input", updatePasswordValidity);
  ageInput.addEventListener("input", updateAgeConsent);
  statusSelect.addEventListener("change", updateStudentStatusFields);
  for (const option of languageOptions) {
    option.addEventListener("change", updateLanguageValidity);
  }

  updateStudentStatusFields();
  updateAgeConsent();
  updateLanguageValidity();
  showConfigurationStatus();

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    updatePasswordValidity();
    updateLanguageValidity();

    if (!signupForm.reportValidity()) return;
    if (!configured) {
      showConfigurationStatus();
      return;
    }

    const formData = new FormData(signupForm);
    const languages = formData.getAll("programming_languages")
      .filter((language) => language !== "Other");
    if (otherLanguageCheckbox.checked) {
      languages.push(`Other: ${otherLanguage.value.trim()}`);
    }

    const profile = {
      full_name: formData.get("full_name").trim(),
      country: formData.get("country").trim(),
      age: Number(formData.get("age")),
      gender: formData.get("gender") || null,
      student_status: formData.get("student_status"),
      school_standard: formData.get("school_standard") || null,
      college_year: formData.get("college_year") || null,
      occupation: formData.get("occupation") || null,
      programming_languages: languages,
      whatsapp_number: formData.get("whatsapp_number") || null,
      guardian_consent: guardianConsent.checked,
      privacy_consent: true
    };

    submitButton.disabled = true;
    setStatus("Creating your account…", "info");

    try {
      const redirectTo = new URL(
        "student-dashboard.html",
        window.location.href
      ).href;
      const data = await requestSupabase(
        `/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`,
        {
          method: "POST",
          body: {
            email: formData.get("email").trim(),
            password: formData.get("password"),
            data: profile
          }
        }
      );

      if (data.access_token) {
        persistSession(data);
        window.location.href = "student-dashboard.html";
      } else {
        setStatus(
          "Account created. Check your email to confirm your address, then log in.",
          "success"
        );
        signupForm.reset();
        updateStudentStatusFields();
        updateAgeConsent();
        updateLanguageValidity();
      }
    } catch (error) {
      const errorMessage = error.message || "Check your connection and try again.";
      const emailRateLimitReached =
        /email rate limit exceeded|over_email_send_rate_limit/i.test(errorMessage);
      setStatus(
        emailRateLimitReached
          ? "Signup email limit reached. Multiple signup emails were sent recently; please try again in about an hour."
          : `Signup failed: ${errorMessage}`,
        "error"
      );
    } finally {
      submitButton.disabled = false;
    }
  });
}

if (loginForm) {
  showConfigurationStatus();
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;
    if (!configured) {
      showConfigurationStatus();
      return;
    }

    const submitButton = loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    setStatus("Signing in…", "info");

    try {
      const session = await requestSupabase(
        "/auth/v1/token?grant_type=password",
        {
          method: "POST",
          body: {
            email: loginForm.elements.email.value.trim(),
            password: loginForm.elements.password.value
          }
        }
      );
      persistSession(session);
      window.location.href = "student-dashboard.html";
    } catch (error) {
      setStatus(
        `Login failed: ${error.message || "Check your connection and try again."}`,
        "error"
      );
    } finally {
      submitButton.disabled = false;
    }
  });
}

const dashboard = document.querySelector("#student-dashboard");
if (dashboard) {
  const dashboardStatus = document.querySelector("[data-dashboard-status]");
  const signOutButton = document.querySelector("#sign-out-button");
  const profileDetails = document.querySelector("#profile-details");
  const learningAccess = document.querySelector("#learning-access");

  function setDashboardStatus(message, kind) {
    dashboardStatus.textContent = message;
    dashboardStatus.dataset.kind = kind;
  }

  function showProfileValue(field, value) {
    const output = document.querySelector(`[data-profile="${field}"]`);
    output.textContent = value || "Not provided";
  }

  async function loadProfile() {
    if (!configured) {
      setDashboardStatus(
        "Supabase is not configured yet. No account data is available.",
        "error"
      );
      return;
    }

    setDashboardStatus("Loading your account…", "info");
    try {
      const callback = new URLSearchParams(window.location.hash.slice(1));
      const callbackError = callback.get("error_description");
      if (callbackError) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
        throw new Error(callbackError);
      }
      const callbackAccessToken = callback.get("access_token");
      if (callbackAccessToken) {
        persistSession({
          access_token: callbackAccessToken,
          refresh_token: callback.get("refresh_token"),
          expires_in: callback.get("expires_in"),
          expires_at: callback.get("expires_at"),
          user: null
        });
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }

      const session = await getValidSession();
      if (!session) {
        window.location.replace("login.html");
        return;
      }

      const user = session.user || await requestSupabase(
        "/auth/v1/user",
        { accessToken: session.access_token }
      );
      const search = new URLSearchParams({
        select: "full_name,country,age,gender,student_status,school_standard,college_year,occupation,programming_languages,whatsapp_number",
        user_id: `eq.${user.id}`
      });
      const profiles = await requestSupabase(
        `/rest/v1/student_profiles?${search.toString()}`,
        { accessToken: session.access_token }
      );
      const profile = Array.isArray(profiles) ? profiles[0] : null;
      if (!profile) {
        throw new Error("No student profile was found for this account.");
      }

      document.querySelector("#profile-email").textContent = user.email || "";
      showProfileValue("full_name", profile.full_name);
      showProfileValue("country", profile.country);
      showProfileValue("age", String(profile.age));
      showProfileValue(
        "gender",
        {
          male: "Male",
          female: "Female",
          other: "Others",
          woman: "Woman",
          man: "Man",
          non_binary: "Non-binary",
          self_describe: "Another identity"
        }[profile.gender] || profile.gender
      );
      showProfileValue(
        "student_status",
        {
          school: `School — ${profile.school_standard}`,
          college: `College / university — ${profile.college_year}`,
          working: `Working — ${profile.occupation}`,
          other: `Other — ${profile.occupation}`
        }[profile.student_status]
      );
      showProfileValue(
        "programming_languages",
        profile.programming_languages.join(", ")
      );
      showProfileValue("whatsapp_number", profile.whatsapp_number);
      profileDetails.hidden = false;
      learningAccess.hidden = false;
      setDashboardStatus("", "success");
    } catch (error) {
      setDashboardStatus(
        `Could not load your account: ${error.message || "Try again."}`,
        "error"
      );
    }
  }

  signOutButton.addEventListener("click", async () => {
    if (!configured) {
      setDashboardStatus("Supabase is not configured.", "error");
      return;
    }
    signOutButton.disabled = true;
    try {
      const session = await getValidSession();
      if (session) {
        await requestSupabase("/auth/v1/logout", {
          method: "POST",
          accessToken: session.access_token
        });
      }
      localStorage.removeItem(sessionStorageKey);
      window.location.href = "login.html";
    } catch (error) {
      setDashboardStatus(
        `Sign out failed: ${error.message || "Try again."}`,
        "error"
      );
    } finally {
      signOutButton.disabled = false;
    }
  });

  loadProfile();
}

const learningPlatform = document.querySelector("#learning-platform");
if (learningPlatform) {
  const learningStatus = document.querySelector("#learning-status");
  const learningGate = document.querySelector("#learning-gate");
  const learningLessons = document.querySelector("#learning-lessons");
  const practiceTools = document.querySelector("#practice-tools");

  function setLearningStatus(message, kind) {
    learningStatus.textContent = message;
    learningStatus.dataset.kind = kind;
  }

  function renderLearningLessons(lessons) {
    const groups = new Map();
    for (const lesson of lessons) {
      if (!groups.has(lesson.course)) {
        const section = document.createElement("section");
        section.className = "lesson-course";
        const heading = document.createElement("h2");
        heading.textContent = lesson.course === "python" ? "Python" : "SQL";
        section.append(heading);
        const grid = document.createElement("div");
        grid.className = "lesson-grid";
        section.append(grid);
        learningLessons.append(section);
        groups.set(lesson.course, grid);
      }

      const card = document.createElement("article");
      card.className = "lesson-card";
      const module = document.createElement("p");
      module.className = "eyebrow";
      module.textContent = `MODULE ${String(lesson.module_number).padStart(2, "0")}`;
      const title = document.createElement("h3");
      title.textContent = lesson.title;
      const summary = document.createElement("p");
      summary.textContent = lesson.summary;
      const explanation = document.createElement("p");
      explanation.className = "lesson-notes";
      explanation.textContent = lesson.lesson_notes;
      const codeLabel = document.createElement("h4");
      codeLabel.textContent = "Example";
      const code = document.createElement("pre");
      code.tabIndex = 0;
      const codeContent = document.createElement("code");
      codeContent.textContent = lesson.example_code;
      code.append(codeContent);
      const exerciseLabel = document.createElement("h4");
      exerciseLabel.textContent = "Try it";
      const exercise = document.createElement("p");
      exercise.textContent = lesson.practice_prompt;
      card.append(module, title, summary, explanation, codeLabel, code, exerciseLabel, exercise);
      groups.get(lesson.course).append(card);
    }
  }

  async function loadLearningPlatform() {
    if (!configured) {
      setLearningStatus(
        "Supabase is not configured. Learning materials cannot be loaded.",
        "error"
      );
      return;
    }

    setLearningStatus("Checking your account…", "info");
    try {
      const session = await getValidSession();
      if (!session) {
        setLearningStatus(
          "Sign in or create a student account to access lessons and practice tools.",
          "info"
        );
        learningGate.hidden = false;
        return;
      }

      const query = new URLSearchParams({
        select: "slug,course,module_number,title,summary,lesson_notes,example_code,practice_prompt",
        order: "course.asc,module_number.asc"
      });
      const lessons = await requestSupabase(
        `/rest/v1/learning_lessons?${query.toString()}`,
        { accessToken: session.access_token }
      );
      if (!Array.isArray(lessons)) {
        throw new Error("Supabase returned an invalid lessons response.");
      }
      if (lessons.length === 0) {
        setLearningStatus(
          "No lessons are available yet. Run supabase-learning-schema.sql in the Supabase SQL Editor.",
          "error"
        );
        return;
      }

      renderLearningLessons(lessons);
      learningLessons.hidden = false;
      practiceTools.hidden = false;
      setLearningStatus("", "success");
    } catch (error) {
      setLearningStatus(
        `Could not load learning materials: ${error.message || "Try again."}`,
        "error"
      );
    }
  }

  loadLearningPlatform();
}
