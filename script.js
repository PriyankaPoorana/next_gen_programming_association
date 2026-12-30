import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const config = window.NGPA_SUPABASE_CONFIG || {};
const configured =
  typeof config.url === "string" &&
  config.url.startsWith("https://") &&
  typeof config.publishableKey === "string" &&
  config.publishableKey.length > 0 &&
  !config.publishableKey.includes("YOUR_");
const supabase = configured
  ? createClient(config.url, config.publishableKey)
  : null;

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
    if (!supabase) {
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
      const { data, error } = await supabase.auth.signUp({
        email: formData.get("email").trim(),
        password: formData.get("password"),
        options: {
          data: profile,
          emailRedirectTo: new URL(
            "student-dashboard.html",
            window.location.href
          ).href
        }
      });

      if (error) {
        setStatus(`Signup failed: ${error.message}`, "error");
      } else if (data.session) {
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
      setStatus(
        `Signup could not reach Supabase: ${error.message || "Check your connection and try again."}`,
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
    if (!supabase) {
      showConfigurationStatus();
      return;
    }

    const submitButton = loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    setStatus("Signing in…", "info");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginForm.elements.email.value.trim(),
        password: loginForm.elements.password.value
      });

      if (error) {
        setStatus(`Login failed: ${error.message}`, "error");
      } else {
        window.location.href = "student-dashboard.html";
      }
    } catch (error) {
      setStatus(
        `Login could not reach Supabase: ${error.message || "Check your connection and try again."}`,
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

  function setDashboardStatus(message, kind) {
    dashboardStatus.textContent = message;
    dashboardStatus.dataset.kind = kind;
  }

  function showProfileValue(field, value) {
    const output = document.querySelector(`[data-profile="${field}"]`);
    output.textContent = value || "Not provided";
  }

  async function loadProfile() {
    if (!supabase) {
      setDashboardStatus(
        "Supabase is not configured yet. No account data is available.",
        "error"
      );
      return;
    }

    setDashboardStatus("Loading your account…", "info");
    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) {
        setDashboardStatus(`Could not load session: ${sessionError.message}`, "error");
        return;
      }
      if (!sessionData.session) {
        window.location.replace("login.html");
        return;
      }

      const user = sessionData.session.user;
      const { data: profile, error } = await supabase
        .from("student_profiles")
        .select(
          "full_name,country,age,gender,student_status,school_standard,college_year,occupation,programming_languages,whatsapp_number"
        )
        .eq("user_id", user.id)
        .single();

      if (error) {
        setDashboardStatus(`Could not load your profile: ${error.message}`, "error");
        return;
      }

      document.querySelector("#profile-email").textContent = user.email || "";
      showProfileValue("full_name", profile.full_name);
      showProfileValue("country", profile.country);
      showProfileValue("age", String(profile.age));
      showProfileValue("gender", profile.gender);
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
      setDashboardStatus("", "success");
    } catch (error) {
      setDashboardStatus(
        `Could not load your account: ${error.message || "Try again."}`,
        "error"
      );
    }
  }

  signOutButton.addEventListener("click", async () => {
    if (!supabase) {
      setDashboardStatus("Supabase is not configured.", "error");
      return;
    }
    signOutButton.disabled = true;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setDashboardStatus(`Could not sign out: ${error.message}`, "error");
      } else {
        window.location.href = "login.html";
      }
    } catch (error) {
      setDashboardStatus(
        `Sign out could not reach Supabase: ${error.message || "Try again."}`,
        "error"
      );
    } finally {
      signOutButton.disabled = false;
    }
  });

  loadProfile();
}
