import Swal from 'sweetalert2';

// Detect if dark mode is active
const isDark = () => document.documentElement.classList.contains('dark');

export async function confirmDeleteChat(chatTitle: string): Promise<boolean> {
  const dark = isDark();
  const result = await Swal.fire({
    title: 'Delete Conversation?',
    text: `Are you sure you want to delete "${chatTitle}"? This cannot be undone.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#18181b',
    cancelButtonColor: '#71717a',
    confirmButtonText: 'Confirm Delete',
    cancelButtonText: 'Cancel',
    customClass: dark ? { popup: 'dark-swal' } : undefined,
  });

  return result.isConfirmed;
}

export async function confirmDeleteBill(billName: string): Promise<boolean> {
  const dark = isDark();
  const result = await Swal.fire({
    title: 'Delete Saved Bill?',
    text: `Remove "${billName}" from your Bill Library? The image and analysis will be removed.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#18181b',
    cancelButtonColor: '#71717a',
    confirmButtonText: 'Confirm Delete',
    cancelButtonText: 'Cancel',
    customClass: dark ? { popup: 'dark-swal' } : undefined,
  });

  return result.isConfirmed;
}

export async function confirmLogout(): Promise<boolean> {
  const dark = isDark();
  const result = await Swal.fire({
    title: 'Sign Out?',
    text: 'Are you sure you want to log out of your account?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#18181b',
    cancelButtonColor: '#71717a',
    confirmButtonText: 'Log out',
    cancelButtonText: 'Cancel',
    customClass: dark ? { popup: 'dark-swal' } : undefined,
  });

  return result.isConfirmed;
}

export function showToast(title: string, icon: 'success' | 'error' | 'info' | 'warning' = 'success') {
  const dark = isDark();
  const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2600,
    timerProgressBar: true,
    customClass: dark ? { popup: 'dark-swal' } : undefined,
  });

  Toast.fire({
    icon,
    title,
  });
}
