
/* =====================================================
   CHITKARA CARPOOL - GLOBAL THEME SYNC
===================================================== */

(function () {
  function applyTheme() {
    const savedTheme = localStorage.getItem("theme") || "light";

    document.documentElement.classList.toggle(
      "dark-mode",
      savedTheme === "dark"
    );
  }

  // Apply theme when dashboard loads
  applyTheme();

  // Listen for theme changes from the React app
  window.addEventListener("storage", function (event) {
    if (event.key === "theme") {
      applyTheme();
    }
  });
})();
