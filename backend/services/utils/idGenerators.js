// Helper function to generate a unique JOID
function generateJoid(firstName, lastName) {
    const firstInitial = firstName.charAt(0).toUpperCase();
    const lastInitial = lastName.charAt(0).toUpperCase();
    const randomNum = Math.floor(10000 + Math.random() * 90000); // 5-digit number
    return `${firstInitial}${lastInitial}${randomNum}`;
}
function generateOtp(length = 4) {
    let otp = '';
    for (let i = 0; i < length; i++) {
      otp += Math.floor(Math.random() * 10);
    }
    return otp;
  }
  export { generateJoid, generateOtp };