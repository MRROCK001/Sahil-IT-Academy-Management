import { db } from "../firebase/firebase.js";

import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const studentId = document.getElementById("studentId").value.trim();
    const password = document.getElementById("password").value.trim();

    message.innerText = "";

    try {

        const querySnapshot = await getDocs(
            collection(db, "students")
        );

        let studentFound = false;

        querySnapshot.forEach((studentDoc) => {

            const student = studentDoc.data();

            if (
                student.studentId === studentId &&
                student.password === password
            ) {

                studentFound = true;

                localStorage.setItem(
                    "student",
                    JSON.stringify({
                        ...student,
                        firestoreId: studentDoc.id
                    })
                );

            }

        });

        if (studentFound) {

            window.location.href = "dashboard.html";

        } else {

            message.innerText =
                "Invalid Student ID or Password";

        }

    } catch (error) {

        console.error("Login Error:", error);

        message.innerText = "Something went wrong.";

    }

});
