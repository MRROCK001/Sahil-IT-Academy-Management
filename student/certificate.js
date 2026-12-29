import { db } from "../firebase/firebase.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const student = JSON.parse(
    localStorage.getItem("student")
);

const downloadBtn = document.getElementById("downloadBtn");

if (!student || !student.firestoreId) {

    window.location.href = "login.html";

} else {

    downloadBtn.disabled = true;
    downloadBtn.textContent = "Checking Certificate...";

    async function loadCertificate() {

        try {

            const studentRef = doc(
                db,
                "students",
                student.firestoreId
            );

            const studentSnapshot = await getDoc(studentRef);

            if (!studentSnapshot.exists()) {

                downloadBtn.textContent =
                    "Student Not Found";

                return;

            }

            const studentData = studentSnapshot.data();

            if (studentData.certificate) {

                downloadBtn.disabled = false;

                downloadBtn.textContent =
                    "Download Certificate";

                downloadBtn.addEventListener("click", () => {

                    window.open(
                        studentData.certificate,
                        "_blank",
                        "noopener,noreferrer"
                    );

                });

            } else {

                downloadBtn.disabled = true;

                downloadBtn.textContent =
                    "Certificate Not Available";

            }

        } catch (error) {

            console.error(error);

            downloadBtn.textContent =
                "Unable to Load Certificate";

        }

    }

    loadCertificate();

}
