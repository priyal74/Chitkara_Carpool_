/* =====================================================
   CHITKARA CARPOOL - API CLIENT  (frontend <-> backend)
   Loaded on every page BEFORE that page's own script.

   What this file does:
   1. Knows where the backend lives (API_BASE).
   2. Keeps the JWT token in localStorage ("token").
   3. Adds   Authorization: Bearer <token>   to every request.
   4. Redirects to the login page if the token is missing/expired.
   5. Exposes one function per backend endpoint (CarpoolAPI.*).
===================================================== */

(function () {

    // -------------------------------------------------
    // WHERE IS THE BACKEND?
    // - Opened from the backend itself (http://localhost:5000)  -> same origin, no prefix.
    // - Opened with VS Code Live Server (port 5501)             -> call http://<host>:5000
    // - Can be overridden:  window.CARPOOL_API_BASE = "https://..."
    // -------------------------------------------------
    const host =
        (location.hostname && location.protocol !== "file:")
            ? location.hostname
            : "localhost";

    const API_BASE =
        window.CARPOOL_API_BASE ||
        (location.port === "5000" ? "" : "http://" + host + ":5000");


    // -------------------------------------------------
    // SESSION (token + cached user)
    // -------------------------------------------------
    function getToken() {
        return localStorage.getItem("token");
    }

    function getUser() {
        try {
            return JSON.parse(localStorage.getItem("currentUser"));
        } catch (error) {
            return null;
        }
    }

    function setSession(token, user) {
        if (token) {
            localStorage.setItem("token", token);
        }
        if (user) {
            localStorage.setItem("currentUser", JSON.stringify(user));
        }
    }

    function clearSession() {
        [
            "token",
            "currentUser",
            "loggedInUser",
            "user",
            "userName",
            "userEmail",
            "selectedRide",
            "selectedRideId",
            "currentRide"
        ].forEach(function (key) {
            localStorage.removeItem(key);
        });
    }


    // -------------------------------------------------
    // PAGE GUARD
    // Public pages can be opened without logging in.
    // -------------------------------------------------
    const PUBLIC_PAGES = [
        "", "index.html", "signup.html", "forgot.html", "terms.html"
    ];

    function currentPage() {
        return location.pathname.split("/").pop();
    }

    function isPublicPage() {
        return PUBLIC_PAGES.indexOf(currentPage()) !== -1;
    }

    if (!isPublicPage() && !getToken()) {
        window.top.location.replace("/");
    }


    // -------------------------------------------------
    // CORE REQUEST FUNCTION
    // -------------------------------------------------
    async function request(path, options) {

        options = options || {};

        const headers = {};
        const token = getToken();

        if (token) {
            headers["Authorization"] = "Bearer " + token;
        }

        let body;

        if (options.formData) {
            // File upload: the browser sets the multipart boundary itself.
            body = options.formData;
        } else if (options.body !== undefined) {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(options.body);
        }

        let response;

        try {
            response = await fetch(API_BASE + "/api" + path, {
                method: options.method || "GET",
                headers: headers,
                body: body
            });
        } catch (networkError) {
            throw new Error(
                "Cannot reach the server. Please make sure the backend is running (npm start inside the backend folder)."
            );
        }

        let data = {};

        try {
            data = await response.json();
        } catch (parseError) {
            data = {};
        }

        if (!response.ok) {

            // Token expired / invalid -> send the user back to login.
            if (response.status === 401 && token) {
                clearSession();
                if (!isPublicPage()) {
                    window.location.href = "index.html";
                }
            }

            const error = new Error(data.message || "Request failed (" + response.status + ")");
            error.status = response.status;
            throw error;
        }

        return data;
    }


    // -------------------------------------------------
    // ENDPOINTS
    // -------------------------------------------------
    const CarpoolAPI = {

        API_BASE: API_BASE,
        getToken: getToken,
        getUser: getUser,
        setSession: setSession,
        clearSession: clearSession,

        // ---------- AUTH ----------
        signup: function (name, email, password) {
            return request("/auth/signup", {
                method: "POST",
                body: { name: name, email: email, password: password }
            });
        },

        login: async function (email, password) {
            const data = await request("/auth/login", {
                method: "POST",
                body: { email: email, password: password }
            });
            setSession(data.token, data.user);
            return data;
        },

        forgotPassword: function (email) {
            return request("/auth/forgot-password", {
                method: "POST",
                body: { email: email }
            });
        },

        resetPassword: function (email, code, newPassword) {
            return request("/auth/reset-password", {
                method: "POST",
                body: { email: email, code: code, newPassword: newPassword }
            });
        },

        // ---------- PROFILE ----------
        getProfile: async function () {
            const data = await request("/users/me");
            setSession(null, data.user);
            return data.user;
        },

        updateProfile: async function (fields) {
            const data = await request("/users/me", { method: "PUT", body: fields });
            setSession(null, data.user);
            return data.user;
        },

        uploadPhoto: async function (file) {
            const formData = new FormData();
            formData.append("photo", file);          // field name must match multer's .single("photo")
            const data = await request("/users/me/photo", { method: "PUT", formData: formData });
            setSession(null, data.user);
            return data.user;
        },

        deletePhoto: async function () {
            const data = await request("/users/me/photo", { method: "DELETE" });
            setSession(null, data.user);
            return data.user;
        },

        // ---------- RIDES ----------
        createRide: function (ride) {
            return request("/rides", { method: "POST", body: ride });
        },

        getRides: async function () {
            const data = await request("/rides");
            return data.rides;
        },

        getMyRides: async function () {
            const data = await request("/rides/mine");
            return data.rides;
        },

        getRide: function (id) {
            return request("/rides/" + encodeURIComponent(id));
        },

        cancelRide: function (id) {
            return request("/rides/" + encodeURIComponent(id) + "/cancel", { method: "PATCH" });
        },

        // ---------- BOOKINGS (seat requests) ----------
        createBooking: function (rideId) {
            return request("/bookings", { method: "POST", body: { rideId: rideId } });
        },

        getMyBookings: async function () {
            const data = await request("/bookings/mine");
            return data.bookings;
        },

        getRideBookings: async function (rideId) {
            const data = await request("/bookings/ride/" + encodeURIComponent(rideId));
            return data.bookings;
        },

        setBookingStatus: function (id, status) {
            return request("/bookings/" + encodeURIComponent(id) + "/status", {
                method: "PATCH",
                body: { status: status }
            });
        },
        // ---------- NOTIFICATIONS ----------
getNotifications: async function () {
    return await request("/notifications");
},

markNotificationRead: function (id) {
    return request(
        "/notifications/" + encodeURIComponent(id) + "/read",
        { method: "PATCH" }
    );
},

markAllNotificationsRead: function () {
    return request("/notifications/read-all", {
        method: "PATCH"
    });
},

        cancelBooking: function (id) {
            return request("/bookings/" + encodeURIComponent(id) + "/cancel", { method: "PATCH" });
        },

        // ---------- PAYMENT METHODS ----------
        getPayments: async function () {
            const data = await request("/payments");
            return data.payments;
        },

        addPayment: function (payment) {
            return request("/payments", { method: "POST", body: payment });
        },

        deletePayment: function (id) {
            return request("/payments/" + encodeURIComponent(id), { method: "DELETE" });
        },

        // ---------- ADMIN ----------
        adminStats: async function () {
            const data = await request("/admin/stats");
            return data.stats;
        },

        adminUsers: async function () {
            const data = await request("/admin/users");
            return data.users;
        },

        adminRides: async function () {
            const data = await request("/admin/rides");
            return data.rides;
        },

        adminDeleteUser: function (id) {
            return request("/admin/users/" + encodeURIComponent(id), { method: "DELETE" });
        },

        adminDeleteRide: function (id) {
            return request("/rides/" + encodeURIComponent(id), { method: "DELETE" });
        }
    };

    window.CarpoolAPI = CarpoolAPI;


    // -------------------------------------------------
    // SHARED MESSAGE (toast)
    // Several pages call showMessage("...") but only
    // dashboard.js defined it. This shared version is used
    // by every page that does not define its own.
    // -------------------------------------------------
    window.showMessage = function (message) {

        const old = document.getElementById("carpoolToast");

        if (old) {
            old.remove();
        }

        const toast = document.createElement("div");

        toast.id = "carpoolToast";
        toast.textContent = String(message);

        toast.style.cssText =
            "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);" +
            "max-width:90%;padding:12px 20px;border-radius:12px;" +
            "background:#111827;color:#fff;font:500 14px Inter,Arial,sans-serif;" +
            "box-shadow:0 10px 30px rgba(0,0,0,.25);z-index:99999;" +
            "white-space:pre-line;text-align:center;";

        document.body.appendChild(toast);

        setTimeout(function () {
            toast.remove();
        }, 3500);
    };

})();
