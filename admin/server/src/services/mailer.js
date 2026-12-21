// No email provider is set up, so the link is printed in the server's console.
// Replace this with real sending before going live.
export async function sendPasswordReset(email, link) {
  // Whoever can read the logs could use the link.
  if (process.env.NODE_ENV === 'production') {
    console.error('Password reset not sent: no email provider is set up');
    return;
  }
  console.log(`Password reset link for ${email}: ${link}`);
}
