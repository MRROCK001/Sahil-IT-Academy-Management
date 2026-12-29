import { db, storage } from "../firebase/firebase.js";

import {
    collection,
    getDocs,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import {
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";

// DOM Elements
const studentSelect = document.getElementById("studentSelect");
const issueDate = document.getElementById("issueDate");
const generateBtn = document.getElementById("generateBtn");
const downloadPdfBtn = document.getElementById("downloadPdfBtn");

const certificate = document.getElementById("certificate");
const studentName = document.getElementById("studentName");
const courseName = document.getElementById("courseName");
const studentId = document.getElementById("studentId");
const certificateNo = document.getElementById("certificateNo");
const issueDateText = document.getElementById("issueDateText");

let students = [];
let selectedStudent = null;
let isCertificateGenerated = false;
let isUploading = false;

// Default Date
const now = new Date();
const localToday = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
);

issueDate.value = localToday.toISOString().slice(0, 10);

certificate.style.display = "none";
downloadPdfBtn.disabled = true;
generateBtn.disabled = true;

// ======================
// Load Students
// ======================

async function loadStudents() {
    studentSelect.disabled = true;
    studentSelect.innerHTML =
        '<option value="">Loading Students...</option>';

    try {
        const snapshot = await getDocs(
            collection(db, "students")
        );

        console.log("Total students found:", snapshot.size);

        students = [];
        studentSelect.innerHTML =
            '<option value="">Select Student</option>';

        snapshot.forEach((studentDoc) => {
            const data = studentDoc.data();

            students.push({
                ...data,
                firestoreId: studentDoc.id
            });

            const option = document.createElement("option");

            option.value = studentDoc.id;
            option.textContent =
                data.name || "Unnamed Student";

            studentSelect.appendChild(option);
        });

        if (snapshot.empty) {
            studentSelect.innerHTML =
                '<option value="">No Students Found</option>';

            alert("No students found in Firestore.");
        } else {
            generateBtn.disabled = false;
        }

    } catch (error) {
        console.error("Student Load Error:", error);

        studentSelect.innerHTML =
            '<option value="">Unable to Load Students</option>';

        alert(
            "Unable to load students: " + error.message
        );
    } finally {
        studentSelect.disabled = false;
    }
}

loadStudents();

// ======================
// Reset Certificate
// ======================

function resetCertificate() {
    selectedStudent = null;
    isCertificateGenerated = false;
    certificate.style.display = "none";
    downloadPdfBtn.disabled = true;
}

studentSelect.addEventListener("change", resetCertificate);
issueDate.addEventListener("change", resetCertificate);

// ======================
// Generate Certificate
// ======================

generateBtn.addEventListener("click", () => {
    const firestoreId = studentSelect.value;

    if (!firestoreId) {
        alert("Please Select Student.");
        return;
    }

    if (!issueDate.value) {
        alert("Please Select Issue Date.");
        return;
    }

    const student = students.find(
        (item) => item.firestoreId === firestoreId
    );

    if (!student) {
        alert("Student details not found.");
        return;
    }

    const selectedDate = new Date(
        issueDate.value + "T00:00:00"
    );

    if (Number.isNaN(selectedDate.getTime())) {
        alert("Invalid Issue Date.");
        return;
    }

    selectedStudent = student;

    studentName.textContent =
        student.name || "Student Name";

    courseName.textContent =
        student.course || "Course Name";

    studentId.textContent =
        student.studentId || "Not Assigned";

    const year = selectedDate.getFullYear();

    // Prefer an existing permanent certificate number.
    // Otherwise use the student's permanent ID.
    const identifier = String(
        student.studentId || student.firestoreId
    ).replace(/[^a-zA-Z0-9_-]/g, "");

    certificateNo.textContent =
        student.certificateNo ||
        `SITA/${year}/${identifier}`;

    issueDateText.textContent =
        selectedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });

    certificate.style.display = "block";
    isCertificateGenerated = true;
    downloadPdfBtn.disabled = false;
});

// ======================
// Generate, Upload and Download PDF
// ======================

downloadPdfBtn.addEventListener("click", async () => {
    if (!isCertificateGenerated || !selectedStudent) {
        alert("Please Generate Certificate First.");
        return;
    }

    if (isUploading) return;

    if (typeof html2pdf === "undefined") {
        alert("PDF library is not loaded.");
        return;
    }

    const safeName = (
        selectedStudent.name || "Student"
    ).replace(/[\\/:*?"<>|]/g, "").trim();

    const filename = `${safeName}-Certificate.pdf`;

    const options = {
        margin: 0,
        filename,

        image: {
            type: "jpeg",
            quality: 0.98
        },

        html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#fffdf7",
            scrollX: 0,
            scrollY: 0
        },

        jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "landscape"
        }
    };

    isUploading = true;

    downloadPdfBtn.disabled = true;
    generateBtn.disabled = true;
    studentSelect.disabled = true;
    issueDate.disabled = true;

    try {
        downloadPdfBtn.textContent = "Generating PDF...";

        if (document.fonts) {
            await document.fonts.ready;
        }

        const pdfBlob = await html2pdf()
            .set(options)
            .from(certificate)
            .outputPdf("blob");

        downloadPdfBtn.textContent =
            "Uploading Certificate...";

        const storageRef = ref(
            storage,
            `certificates/${selectedStudent.firestoreId}/certificate.pdf`
        );

        await uploadBytes(storageRef, pdfBlob, {
            contentType: "application/pdf"
        });

        const certificateURL =
            await getDownloadURL(storageRef);

        const studentRef = doc(
            db,
            "students",
            selectedStudent.firestoreId
        );

        await updateDoc(studentRef, {
            certificate: certificateURL,
            certificateNo: certificateNo.textContent,
            certificateIssueDate: issueDate.value
        });

        // Download PDF to admin computer
        const blobURL = URL.createObjectURL(pdfBlob);

        const link = document.createElement("a");
        link.href = blobURL;
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(blobURL);
        }, 1000);

        alert(
            "Certificate uploaded successfully!\n" +
            "Student can now access it from the portal."
        );

    } catch (error) {
        console.error("Certificate Error:", error);

        alert(
            "Certificate process failed: " + error.message
        );

    } finally {
        isUploading = false;

        downloadPdfBtn.disabled = !isCertificateGenerated;
        generateBtn.disabled = students.length === 0;
        studentSelect.disabled = false;
        issueDate.disabled = false;

        downloadPdfBtn.textContent = "Download PDF";
    }
});
