
const authForm = document.querySelector("#auth-form");
const authMessage = document.querySelector("#auth-message");

if (authForm) {
    authForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const submitButton = authForm.querySelector('button[type="submit"]');
        const formValues = Object.fromEntries(new FormData(authForm).entries());
        const isRegistering = authForm.dataset.authMode === "register";

        submitButton.disabled = true;
        authMessage.classList.remove("is-error");
        authMessage.textContent = isRegistering
            ? "Creating your account…"
            : "Signing you in…";

        try {
            const result = await window.CravoraAPI.post(
                isRegistering ? "/auth/register/" : "/auth/login/",
                formValues
            );

            window.CravoraAPI.saveToken(result.token);

            sessionStorage.setItem(
                "cravoraLoginSuccess",
                JSON.stringify({
                    type: isRegistering ? "register" : "login"
                })
            );

            window.location.href = "index.html";

        } catch (error) {
            authMessage.classList.add("is-error");
            authMessage.textContent = error.message;
            submitButton.disabled = false;
        }
    });
}
