
/* =====================================================
   CHITKARA CARPOOL - DASHBOARD
===================================================== */


/* =====================================================
   CURRENT USER
===================================================== */

const currentUser =
    JSON.parse(
        localStorage.getItem("currentUser")
    );


/* =====================================================
   PAGE PROTECTION
===================================================== */

if (!currentUser) {
    window.top.location.href = "/";
}


/* =====================================================
   DOM
===================================================== */

const dashboardUserName =
    document.getElementById("dashboardUserName");

const profileAvatar =
    document.getElementById("profileAvatar");

const pickup =
    document.getElementById("pickup");

const destination =
    document.getElementById("destination");

const date =
    document.getElementById("date");

const rideContainer =
    document.getElementById("rideContainer");

const noResults =
    document.getElementById("noResults");

const resultCount =
    document.getElementById("resultCount");

const sortSelect =
    document.getElementById("sortSelect");


/* =====================================================
   CURRENT USER
===================================================== */

const loggedUserName =
    currentUser?.name ||
    currentUser?.fullName ||
    "Student";

if (dashboardUserName) {
    dashboardUserName.textContent = loggedUserName;
}

if (profileAvatar) {
    profileAvatar.textContent =
        loggedUserName.charAt(0).toUpperCase();
}


/* =====================================================
   RIDE DATA
===================================================== */

let allRides = [];


/* =====================================================
   TOMORROW
===================================================== */

function getTomorrow() {
    const d = new Date();
    d.setDate(d.getDate() + 1);

    return d.toISOString().split("T")[0];
}


/* =====================================================
   LOAD RIDES
===================================================== */

async function loadRides() {
    try {
        allRides = await CarpoolAPI.getRides();
    } catch (error) {
        allRides = [];
        showMessage(error.message);
    }

    displayRides(allRides);
    loadUpcomingRide();
}


/* =====================================================
   DISPLAY RIDES
===================================================== */

function displayRides(rides) {
    if (!rideContainer) return;

    rideContainer.innerHTML = "";

    if (rides.length === 0) {
        if (noResults) noResults.style.display = "block";

        if (resultCount) {
            resultCount.textContent = "No matching rides found.";
        }

        return;
    }

    if (noResults) noResults.style.display = "none";

    if (resultCount) {
        resultCount.textContent =
            `Showing ${rides.length} available ride${rides.length === 1 ? "" : "s"}`;
    }

    rides.forEach(ride => {
        const card = createRideCard(ride);
        rideContainer.appendChild(card);
    });
}


/* =====================================================
   CREATE RIDE CARD
===================================================== */

function createRideCard(ride) {
    const card = document.createElement("div");

    card.className = "ride-card";

    const initial = (
        ride.driverName || "S"
    ).charAt(0).toUpperCase();

    const rating = ride.rating || 4.8;
    const reviews = ride.reviews || 24;

    const seatsLeft =
        ride.seatsLeft ??
        ride.seats ??
        0;

    const price = ride.price || 0;

    card.innerHTML = `
        <div class="ride-driver">

            <div class="ride-avatar">
                ${initial}
            </div>

            <div class="ride-driver-info">
                <strong>
                    ${escapeHTML(ride.driverName || "Chitkara Student")}
                </strong>

                <span>
                    ★ ${rating} (${reviews} reviews)
                </span>
            </div>

            <div class="verified-small">
                ✓ Verified
            </div>

        </div>

        <div class="ride-route">

            <div class="route-location">
                <div class="route-dot pickup-dot">●</div>

                <div>
                    <small>PICKUP</small>
                    <strong>
                        ${escapeHTML(ride.pickup || ride.pickupLocation || "Pickup")}
                    </strong>
                </div>
            </div>

            <div class="route-line-small"></div>

            <div class="route-location">
                <div class="route-dot destination-dot">●</div>

                <div>
                    <small>DESTINATION</small>
                    <strong>
                        ${escapeHTML(ride.destination || ride.destinationLocation || "Chitkara University")}
                    </strong>
                </div>
            </div>

        </div>

        <div class="ride-meta">
            <span>
                ◷ ${formatTime(ride.time || ride.rideTime || "08:00")}
            </span>

            <span>
                ◉ ${seatsLeft} seats
            </span>

            <strong>₹${price}</strong>
        </div>

        <div class="ride-card-footer">
            <div>
                <small>
                    ${formatDate(ride.date || ride.rideDate)}
                </small>

                <span>
                    ${escapeHTML(ride.carModel || ride.carName || "Car")}
                    •
                    ${escapeHTML(ride.carColor || "Car")}
                </span>
            </div>

            <button
                class="view-ride-button"
                onclick="viewRide('${escapeHTML(ride.id)}')"
            >
                View Ride →
            </button>
        </div>
    `;

    return card;
}


/* =====================================================
   SEARCH RIDES
===================================================== */

function searchRides() {
    const selectedPickup =
        pickup ? pickup.value.trim().toLowerCase() : "";

    const selectedDestination =
        destination ? destination.value.trim().toLowerCase() : "";

    const selectedDate =
        date ? date.value : "";

    let filtered = [...allRides];

    if (selectedPickup) {
        filtered = filtered.filter(ride => {
            const ridePickup = (
                ride.pickup ||
                ride.pickupLocation ||
                ""
            ).toString().trim().toLowerCase();

            return ridePickup.includes(selectedPickup);
        });
    }

    if (selectedDestination) {
        filtered = filtered.filter(ride => {
            const rideDestination = (
                ride.destination ||
                ride.destinationLocation ||
                ""
            ).toString().trim().toLowerCase();

            return rideDestination.includes(selectedDestination);
        });
    }

    if (selectedDate) {
        filtered = filtered.filter(ride => {
            const rideDate = (
                ride.date ||
                ride.rideDate ||
                ""
            ).toString().trim();

            return rideDate === selectedDate;
        });
    }

    displayRides(filtered);

    const resultsSection =
        document.querySelector(".results-section");

    if (resultsSection) {
        resultsSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}


/* =====================================================
   SEARCH BUTTON
===================================================== */

document.addEventListener("DOMContentLoaded", function () {
    const searchButton =
        document.getElementById("searchButton");

    if (searchButton) {
        searchButton.addEventListener("click", function (event) {
            event.preventDefault();
            searchRides();
        });
    }
});


/* =====================================================
   SORT RIDES
===================================================== */

if (sortSelect) {
    sortSelect.addEventListener("change", function () {
        let sorted = [...allRides];

        if (this.value === "price") {
            sorted.sort((a, b) =>
                Number(a.price || 0) - Number(b.price || 0)
            );
        } else if (this.value === "seats") {
            sorted.sort((a, b) =>
                Number(b.seatsLeft ?? b.seats ?? 0) -
                Number(a.seatsLeft ?? a.seats ?? 0)
            );
        } else {
            sorted.sort((a, b) =>
                (a.time || a.rideTime || "").localeCompare(
                    b.time || b.rideTime || ""
                )
            );
        }

        displayRides(sorted);
    });
}


/* =====================================================
   QUICK SEARCH
===================================================== */

function quickSearch(location) {
    if (pickup) pickup.value = location;

    if (destination) {
        destination.value = "Chitkara University";
    }

    searchRides();
}


/* =====================================================
   VIEW RIDE
===================================================== */

function viewRide(rideId) {
    const ride = allRides.find(
        item => String(item.id) === String(rideId)
    );

    if (!ride) {
        showMessage("Ride details could not be found.");
        return;
    }

    localStorage.setItem("selectedRide", JSON.stringify(ride));
    localStorage.setItem("selectedRideId", ride.id);

    window.top.location.href = "/find";
}


/* =====================================================
   UPCOMING RIDE
===================================================== */

async function loadUpcomingRide() {
    const container =
        document.getElementById("upcomingRide");

    if (!container) return;

    let myRides = [];

    try {
        const results = await Promise.all([
            CarpoolAPI.getMyBookings(),
            CarpoolAPI.getMyRides()
        ]);

        myRides = results[0].concat(results[1]);

    } catch (error) {
        myRides = [];
    }

    const now = new Date();

    const today =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    const upcoming = myRides
        .filter(ride =>
            (
                ride.status === "upcoming" ||
                ride.status === "pending"
            ) &&
            String(ride.date) >= today
        )
        .sort((a, b) =>
            (a.date + a.time).localeCompare(b.date + b.time)
        )[0];

    if (!upcoming) {
        container.innerHTML = `
            <div class="empty-upcoming">
                <div></div>

                <p>No upcoming rides yet.</p>

                <button onclick="scrollToFindRide()">
                    Find a Ride
                </button>
            </div>
        `;

        return;
    }

    container.innerHTML = `
        <div class="upcoming-ride-card">

            <div>
                <span>
                    ${formatDate(upcoming.date || upcoming.rideDate)}
                </span>

                <h3>
                    ${escapeHTML(upcoming.pickup || "Pickup")}
                    →
                    ${escapeHTML(upcoming.destination || "Destination")}
                </h3>

                <p>
                    ${formatTime(upcoming.time || upcoming.rideTime || "08:00")}
                </p>
            </div>

            <span class="upcoming-status">
                ${escapeHTML(upcoming.status || "upcoming")}
            </span>

        </div>
    `;
}


/* =====================================================
   SCROLL TO FIND RIDE
===================================================== */

function scrollToFindRide() {
    const section = document.getElementById("findRide");

    if (section) {
        section.scrollIntoView({ behavior: "smooth" });
    }
}


/* =====================================================
   POST RIDE
===================================================== */

function goToOfferRide() {
    window.top.location.href = "/post";
}


/* =====================================================
   LOGOUT
===================================================== */

function logout() {
    CarpoolAPI.clearSession();
    window.top.location.href = "/";
}


/* =====================================================
   SIDEBAR
===================================================== */

function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");

    if (sidebar) {
        sidebar.classList.toggle("open");
    }
}


/* =====================================================
   MESSAGE
===================================================== */

function showMessage(message) {
    alert(message);
}


/* =====================================================
   NAVIGATION
===================================================== */

function openMessages() {
    showMessage("Messages feature coming soon.");
}


function openProfile() {
    window.top.location.href = "/profile";
}


function openSettings() {
    window.top.location.href = "/settings";
}


/* =====================================================
   NOTIFICATIONS SYSTEM
===================================================== */

let notificationData = [];
let notificationUnreadCount = 0;


/* NOTIFICATION STYLES */

function createNotificationStyles() {
    if (document.getElementById("notificationStyles")) return;

    const style = document.createElement("style");
    style.id = "notificationStyles";

    style.textContent = `
        .notification-overlay {
            position: fixed;
            inset: 0;
            background: rgba(20,15,30,.48);
            z-index: 99998;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 18px;
        }

        .notification-modal {
            width: 100%;
            max-width: 520px;
            max-height: 82vh;
            overflow: hidden;
            background: #fff;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0,0,0,.2);
            display: flex;
            flex-direction: column;
            color: #292333;
        }

        .notification-header {
            padding: 22px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid #eee8f4;
        }

        .notification-header h2 {
            margin: 0;
            font-size: 21px;
        }

        .notification-header p {
            margin: 5px 0 0;
            font-size: 13px;
            color: #82798d;
        }

        .notification-close {
            border: none;
            background: #f3eef8;
            color: #7959a2;
            border-radius: 50%;
            width: 35px;
            height: 35px;
            font-size: 22px;
            cursor: pointer;
        }

        .notification-actions {
            padding: 12px 20px;
            display: flex;
            justify-content: flex-end;
            border-bottom: 1px solid #eee8f4;
        }

        .notification-actions button {
            border: none;
            background: transparent;
            color: #7959a2;
            font-weight: 700;
            cursor: pointer;
        }

        .notification-list {
            overflow-y: auto;
            padding: 10px 18px 18px;
        }

        .notification-item {
            display: flex;
            gap: 13px;
            padding: 16px 10px;
            border-bottom: 1px solid #f0ebf4;
            border-radius: 10px;
        }

        .notification-item.unread {
            background: #f8f4fc;
        }

        .notification-icon {
            width: 40px;
            height: 40px;
            min-width: 40px;
            border-radius: 50%;
            background: #eee5f8;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #7959a2;
            font-size: 19px;
        }

        .notification-content {
            flex: 1;
            min-width: 0;
        }

        .notification-content h3 {
            margin: 0 0 5px;
            font-size: 14px;
        }

        .notification-content p {
            margin: 0;
            color: #716a7a;
            font-size: 13px;
            line-height: 1.5;
            overflow-wrap: anywhere;
        }

        .notification-time {
            display: block;
            margin-top: 8px;
            color: #9990a3;
            font-size: 11px;
        }

        .notification-read-button {
            align-self: center;
            border: none;
            background: #eee5f8;
            color: #7959a2;
            padding: 7px 10px;
            border-radius: 8px;
            font-size: 11px;
            cursor: pointer;
            white-space: nowrap;
        }

        .notification-empty {
            text-align: center;
            padding: 45px 15px;
            color: #82798d;
        }

        .notification-empty strong {
            display: block;
            margin: 10px 0 5px;
            color: #393044;
        }

        .notification-badge {
            position: absolute;
            top: -7px;
            right: -8px;
            min-width: 18px;
            height: 18px;
            padding: 0 4px;
            border-radius: 20px;
            background: #e34d73;
            color: white;
            font-size: 10px;
            font-weight: 700;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        @media (max-width: 500px) {
            .notification-modal {
                max-height: 88vh;
            }

            .notification-item {
                padding: 13px 5px;
            }
        }
    `;

    document.head.appendChild(style);
}


/* LOAD NOTIFICATIONS */

async function loadNotifications(silent = false) {
    try {
        const response = await CarpoolAPI.getNotifications();

        notificationData = response.notifications || [];
        notificationUnreadCount = Number(response.unreadCount || 0);

        updateNotificationBadge();

        return notificationData;

    } catch (error) {
        console.error("Notification loading failed:", error);

        if (!silent) {
            showMessage(
                error.message || "Could not load notifications."
            );
        }

        return [];
    }
}


/* UPDATE BELL BADGE */

function updateNotificationBadge() {
    const bell = document.querySelector(
        '[onclick*="openNotifications"]'
    );

    if (!bell) return;

    if (getComputedStyle(bell).position === "static") {
        bell.style.position = "relative";
    }

    let badge = bell.querySelector(".notification-badge");

    if (!badge) {
        badge = document.createElement("span");
        badge.className = "notification-badge";
        bell.appendChild(badge);
    }

    if (notificationUnreadCount > 0) {
        badge.textContent =
            notificationUnreadCount > 99
                ? "99+"
                : notificationUnreadCount;

        badge.style.display = "flex";

    } else {
        badge.style.display = "none";
    }
}


/* FORMAT NOTIFICATION TIME */

function formatNotificationTime(value) {
    if (!value) return "";

    const d = new Date(value);

    if (Number.isNaN(d.getTime())) return "";

    return d.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


/* NOTIFICATION ICON */

function getNotificationIcon(type) {
    const icons = {
        booking: "🔔",
        accepted: "✅",
        rejected: "❌",
        cancelled: "↩️",
        ride_posted: "🚗"
    };

    return icons[type] || "🔔";
}


/* RENDER NOTIFICATIONS */

function renderNotifications() {
    const list = document.getElementById("notificationList");

    if (!list) return;

    if (notificationData.length === 0) {
        list.innerHTML = `
            <div class="notification-empty">
                <div style="font-size:35px;">🔔</div>
                <strong>You're all caught up!</strong>
                <span>No notifications yet.</span>
            </div>
        `;

        return;
    }

    list.innerHTML = notificationData.map(notification => {
        const id = escapeHTML(notification._id || notification.id);
        const title = escapeHTML(notification.title || "Notification");
        const message = escapeHTML(notification.message || "");
        const time = escapeHTML(
            formatNotificationTime(notification.createdAt)
        );

        const icon = getNotificationIcon(notification.type);

        return `
            <div class="notification-item ${notification.isRead ? "" : "unread"}">

                <div class="notification-icon">
                    ${icon}
                </div>

                <div class="notification-content">
                    <h3>${title}</h3>
                    <p>${message}</p>
                    <span class="notification-time">${time}</span>
                </div>

                ${
                    notification.isRead
                        ? ""
                        : `
                            <button
                                class="notification-read-button"
                                onclick="markNotificationRead('${id}')"
                            >
                                Mark read
                            </button>
                        `
                }

            </div>
        `;
    }).join("");
}


/* OPEN NOTIFICATIONS */

async function openNotifications() {
    createNotificationStyles();

    const oldModal =
        document.getElementById("notificationOverlay");

    if (oldModal) oldModal.remove();

    const overlay = document.createElement("div");

    overlay.id = "notificationOverlay";
    overlay.className = "notification-overlay";

    overlay.innerHTML = `
        <div class="notification-modal">

            <div class="notification-header">
                <div>
                    <h2>Notifications</h2>
                    <p>Your latest ride and booking updates</p>
                </div>

                <button
                    class="notification-close"
                    onclick="closeNotifications()"
                    aria-label="Close"
                >
                    ×
                </button>
            </div>

            <div class="notification-actions">
                <button
                    type="button"
                    onclick="markAllNotificationsRead()"
                >
                    Mark all as read
                </button>
            </div>

            <div class="notification-list" id="notificationList">
                <div class="notification-empty">
                    Loading notifications...
                </div>
            </div>

        </div>
    `;

    document.body.appendChild(overlay);

    overlay.addEventListener("click", function(event) {
        if (event.target === overlay) {
            closeNotifications();
        }
    });

    await loadNotifications();
    renderNotifications();
}


/* MARK ONE AS READ */

async function markNotificationRead(id) {
    try {
        await CarpoolAPI.markNotificationRead(id);

        const notification = notificationData.find(
            item => String(item._id || item.id) === String(id)
        );

        if (notification && !notification.isRead) {
            notification.isRead = true;

            notificationUnreadCount = Math.max(
                0,
                notificationUnreadCount - 1
            );
        }

        updateNotificationBadge();
        renderNotifications();

    } catch (error) {
        showMessage(
            error.message || "Could not update notification."
        );
    }
}


/* MARK ALL AS READ */

async function markAllNotificationsRead() {
    try {
        await CarpoolAPI.markAllNotificationsRead();

        notificationData.forEach(notification => {
            notification.isRead = true;
        });

        notificationUnreadCount = 0;

        updateNotificationBadge();
        renderNotifications();

        showMessage("All notifications marked as read.");

    } catch (error) {
        showMessage(
            error.message || "Could not update notifications."
        );
    }
}


/* CLOSE NOTIFICATIONS */

function closeNotifications() {
    const overlay =
        document.getElementById("notificationOverlay");

    if (overlay) overlay.remove();
}


/* =====================================================
   SAFETY MODAL
===================================================== */

function createSafetyModal() {
    if (document.getElementById("safetyModal")) {
        return;
    }

    const modal = document.createElement("div");

    modal.id = "safetyModal";
    modal.className = "safety-modal";

    modal.innerHTML = `
        <div class="safety-modal-box">

            <button
                type="button"
                class="safety-close"
                id="safetyCloseBtn"
                aria-label="Close"
            >
                ×
            </button>

            <div class="safety-modal-icon">
                <div class="shield-icon">✓</div>
            </div>

            <div class="safety-modal-header">
                <span>CHITKARA CARPOOL</span>

                <h2>Travel Safe</h2>

                <p>
                    Your safety comes first.
                    Follow these simple guidelines
                    for a comfortable and secure journey.
                </p>
            </div>

            <div class="safety-tips">

                <div class="safety-tip">
                    <div class="tip-icon">✓</div>

                    <div>
                        <h3>Travel with verified students</h3>
                        <p>
                            Prefer rides from verified
                            Chitkara students.
                        </p>
                    </div>
                </div>

                <div class="safety-tip">
                    <div class="tip-icon"></div>

                    <div>
                        <h3>Confirm vehicle details</h3>
                        <p>
                            Check the vehicle and driver
                            details before starting your ride.
                        </p>
                    </div>
                </div>

                <div class="safety-tip">
                    <div class="tip-icon">📍</div>

                    <div>
                        <h3>Meet at a safe pickup point</h3>
                        <p>
                            Always meet at the selected
                            and known pickup location.
                        </p>
                    </div>
                </div>

                <div class="safety-tip">
                    <div class="tip-icon">⏰</div>

                    <div>
                        <h3>Be punctual</h3>
                        <p>
                            Arrive on time so everyone
                            can travel comfortably.
                        </p>
                    </div>
                </div>

                <div class="safety-tip">
                    <div class="tip-icon warning">!</div>

                    <div>
                        <h3>Report suspicious activity</h3>
                        <p>
                            If something feels unsafe,
                            report it immediately.
                        </p>
                    </div>
                </div>

            </div>

            <div class="safety-modal-footer">
                <span>🛡️ Safe rides. Trusted students.</span>

                <button
                    type="button"
                    id="safetyGotItBtn"
                >
                    Got it
                </button>
            </div>

        </div>
    `;

    document.body.appendChild(modal);

    document
        .getElementById("safetyCloseBtn")
        .addEventListener("click", closeSafety);

    document
        .getElementById("safetyGotItBtn")
        .addEventListener("click", closeSafety);

    modal.addEventListener("click", function(event) {
        if (event.target === modal) {
            closeSafety();
        }
    });
}


/* =====================================================
   OPEN SAFETY
===================================================== */

function showSafety() {
    createSafetyModal();

    const modal = document.getElementById("safetyModal");

    if (!modal) return;

    document.body.classList.add("modal-open");

    requestAnimationFrame(function() {
        modal.classList.add("show");
    });
}


/* =====================================================
   CLOSE SAFETY
===================================================== */

function closeSafety() {
    const modal = document.getElementById("safetyModal");

    if (!modal) return;

    modal.classList.remove("show");

    document.body.classList.remove("modal-open");

    setTimeout(function() {
        if (modal.parentNode) {
            modal.remove();
        }
    }, 300);
}


/* =====================================================
   KNOW MORE BUTTON
===================================================== */

document.addEventListener("DOMContentLoaded", function() {
    const knowMoreBtn =
        document.getElementById("knowMoreBtn");

    if (knowMoreBtn) {
        knowMoreBtn.addEventListener("click", function(event) {
            event.preventDefault();
            showSafety();
        });
    }
});


/* =====================================================
   ESC KEY
===================================================== */

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeSafety();
        closeNotifications();
    }
});


/* =====================================================
   DATE FORMAT
===================================================== */

function formatDate(value) {
    if (!value) return "Date not set";

    const d = new Date(value + "T00:00:00");

    if (Number.isNaN(d.getTime())) {
        return value;
    }

    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


/* =====================================================
   TIME FORMAT
===================================================== */

function formatTime(value) {
    if (!value) return "Time not set";

    const parts = value.split(":");

    if (parts.length < 2) {
        return value;
    }

    let hour = Number(parts[0]);

    const minute = parts[1];

    const period = hour >= 12 ? "PM" : "AM";

    hour = hour % 12 || 12;

    return `${hour}:${minute} ${period}`;
}


/* =====================================================
   HTML ESCAPE
===================================================== */

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* =====================================================
   INITIAL LOAD
===================================================== */

loadRides();

/* Load unread notification count when dashboard opens */
loadNotifications();

/* =====================================================
   AUTO REFRESH NOTIFICATIONS EVERY 10 SECONDS
===================================================== */

setInterval(async function () {

    // Refresh only when dashboard is visible
    if (document.hidden) return;

    await loadNotifications(true);

    // If notification modal is open, refresh its contents too
    if (document.getElementById("notificationOverlay")) {
        renderNotifications();
    }

}, 10000);

