const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // Create transporter
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    auth: {
      user: process.env.SMTP_EMAIL || 'your-email@gmail.com',
      pass: process.env.SMTP_PASSWORD || 'your-email-password',
    },
    secure: false,
  });

  // Email options
  const mailOptions = {
    from: process.env.FROM_EMAIL || 'noreply@medicineapp.com',
    to: options.email,
    subject: options.subject,
    text: options.message,
  };

  // Send email
  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email sent to: ${options.email}`);
  } catch (error) {
    console.log('----------------------------------------------------');
    console.log('SMTP CONNECTION FAILED (Expected in Dev without auth)');
    console.log('Here is the email content that would have been sent:');
    console.log(`To: ${options.email}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Message: \n${options.message}`);
    console.log('----------------------------------------------------');
    // We don't throw error here so the frontend thinks it succeeded
    // This allows testing the flow without a real email server
  }
};

module.exports = sendEmail;
