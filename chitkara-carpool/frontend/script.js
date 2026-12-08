// =====================================================
// GET ELEMENTS
// =====================================================

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

const errorMessage = document.getElementById("errorMessage");
const successMessage = document.getElementById("successMessage");


// =====================================================
// PASSWORD SHOW / HIDE
// =====================================================

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";
        togglePassword.textContent = "◉";

    } else {

        passwordInput.type = "password";
        togglePassword.textContent = "◉";

    }

});


// =====================================================
// EMAIL VALIDATION
// =====================================================

function validateEmail(email) {

    // Check whether email ends with Chitkara domain
    if (!email.endsWith("@chitkara.edu.in")) {
        return false;
    }

    // Basic email format
    const emailPattern =
        /^[a-zA-Z0-9._%+-]+@chitkara\.edu\.in$/;

    return emailPattern.test(email);
}


// =====================================================
// PASSWORD VALIDATION
// =====================================================

function validatePassword(password) {

    // Minimum 6 characters
    if (password.length < 6) {
        return false;
    }

    return true;
}


// =====================================================
// SHOW ERROR
// =====================================================

function showError(message) {

    errorMessage.textContent = message;
    successMessage.textContent = "";

}


// =====================================================
// SHOW SUCCESS
// =====================================================

function showSuccess(message) {

    successMessage.textContent = message;
    errorMessage.textContent = "";

}


// =====================================================
// REMOVE ERROR WHEN USER STARTS TYPING
// =====================================================

emailInput.addEventListener("input", function () {

    errorMessage.textContent = "";

});


passwordInput.addEventListener("input", function () {

    errorMessage.textContent = "";

});


// =====================================================
// LOGIN FORM
// =====================================================

loginForm.addEventListener("submit", async function (event) {

    // Stop page from refreshing
    event.preventDefault();


    // Clear previous messages

    errorMessage.textContent = "";
    successMessage.textContent = "";


    // Get values

    const email =
        emailInput.value.trim().toLowerCase();

    const password =
        passwordInput.value.trim();


    // =================================================
    // 1. EMPTY EMAIL
    // =================================================

    if (email === "") {

        showError("Please enter your Chitkara email address.");

        emailInput.focus();

        return;
    }


    // =================================================
    // 2. EMAIL FORMAT
    // =================================================

    if (!validateEmail(email)) {

        showError(
            "Please enter a valid Chitkara email ending with @chitkara.edu.in"
        );

        emailInput.focus();

        return;
    }


    // =================================================
    // 3. EMPTY PASSWORD
    // =================================================

    if (password === "") {

        showError("Please enter your password.");

        passwordInput.focus();

        return;
    }


    // =================================================
    // 4. PASSWORD LENGTH
    // =================================================

    if (!validatePassword(password)) {

        showError(
            "Password must contain at least 6 characters."
        );

        passwordInput.focus();

        return;
    }


    // =================================================
    // CALL THE BACKEND  ->  POST /api/auth/login
    // The server checks the password (bcrypt) and sends back
    // a JWT token + the user. CarpoolAPI.login() saves both.
    // =================================================

    const loginButton =
        loginForm.querySelector(".login-button");

    loginButton.disabled = true;

    try {

        const data =
            await CarpoolAPI.login(email, password);


        // =============================================
        // REMEMBER ME (only the email is remembered)
        // =============================================

        const rememberMe =
            document.getElementById("rememberMe");

        if (rememberMe.checked) {

            localStorage.setItem(
                "rememberedEmail",
                email
            );

        } else {

            localStorage.removeItem(
                "rememberedEmail"
            );

        }


        showSuccess(
            "Login successful! Redirecting..."
        );


        // =============================================
        // REDIRECT (admins go to the admin panel)
        // =============================================

        setTimeout(function () {

            window.location.href =
                data.user.role === "admin"
                    ? "admin.html"
                    : "dashboard.html";

        }, 800);

    } catch (error) {

        showError(error.message);

        loginButton.disabled = false;

    }

});


// =====================================================
// LOAD REMEMBERED EMAIL
// =====================================================

const rememberedEmail =
    localStorage.getItem("rememberedEmail");


if (rememberedEmail) {

    emailInput.value = rememberedEmail;

    document.getElementById("rememberMe").checked = true;

}