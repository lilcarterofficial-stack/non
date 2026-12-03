
// 1. SELECT HTML ELEMENTS

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");


// 2. MOBILE NAVIGATION

menuToggle.addEventListener("click", function () {

    navLinks.classList.toggle("open");

});


// 3. CLOSE MENU AFTER CLICKING A LINK

const navigationLinks = navLinks.querySelectorAll("a");

navigationLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        navLinks.classList.remove("open");

    });

});


// 4. AUTOMATIC COPYRIGHT YEAR

document.getElementById("year").textContent =
    new Date().getFullYear();


// 5. EMAIL SIGNUP FORM

const joinForm = document.getElementById("joinForm");

joinForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email = document.getElementById("email");

    const message = document.getElementById("formMessage");

    if (!email.checkValidity()) {
        email.reportValidity();
        return;
    }

    message.textContent =
        "Thank you for your interest in Plaude Connex!";

    email.value = "";

});
