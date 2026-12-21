import Swal from "sweetalert2";

function isDarkMode(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export async function confirmDelete(
  title: string,
  text: string,
  confirmButtonText = "ยืนยันการลบ"
): Promise<boolean> {
  const dark = isDarkMode();
  const result = await Swal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#e11d48",
    cancelButtonColor: "#64748b",
    confirmButtonText,
    cancelButtonText: "ยกเลิก",
    reverseButtons: true,
    background: dark ? "#0f172a" : "#ffffff",
    color: dark ? "#f8fafc" : "#0f172a",
  });
  return result.isConfirmed;
}

export async function showSuccessAlert(title: string, text?: string) {
  const dark = isDarkMode();
  await Swal.fire({
    title,
    text,
    icon: "success",
    timer: 1600,
    showConfirmButton: false,
    background: dark ? "#0f172a" : "#ffffff",
    color: dark ? "#f8fafc" : "#0f172a",
  });
}

export async function showErrorAlert(title: string, text?: string) {
  const dark = isDarkMode();
  await Swal.fire({
    title,
    text,
    icon: "error",
    confirmButtonColor: "#0284c7",
    confirmButtonText: "ตกลง",
    background: dark ? "#0f172a" : "#ffffff",
    color: dark ? "#f8fafc" : "#0f172a",
  });
}
