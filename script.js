const registrationForm = document.querySelector("#registration-form");

if (registrationForm) {
  registrationForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!registrationForm.reportValidity()) {
      return;
    }

    const formData = new FormData(registrationForm);
    const name = formData.get("name");
    const email = formData.get("email");
    const course = formData.get("course");
    const experience = formData.get("experience");
    const subject = encodeURIComponent("Student registration interest");
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nInterested in: ${course}\nCoding experience: ${experience}`
    );

    window.location.href = `mailto:jacklinepooranachandran@gmail.com?subject=${subject}&body=${body}`;
    document.querySelector("#form-status").textContent =
      "Your email app should open with your registration details. Please send the email to complete your request.";
  });
}
