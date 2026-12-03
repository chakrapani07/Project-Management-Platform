// public/theme-init.js
(function () {
    var theme = null;
    try {
        var raw = localStorage.getItem("pm:v1:theme");
        theme = raw ? JSON.parse(raw).d : localStorage.getItem("pm_theme");
    } catch (e) {
        theme = null;
    }
    if (theme !== "dark" && theme !== "light") {
        theme = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    document.documentElement.dataset.theme = theme;
})();