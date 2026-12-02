const DEFAULT_EMAIL_TEMPLATES = {
  RESET_PASSWORD: {
    name: 'Reset Password',
    category: 'authentication',
    subject: 'Reset Your hireflow.example.com Account Password',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Password Reset Request</h2>
  <p>Hello,</p>
  <p>We received a request to reset your password for your <b>hireflow.example.com</b> account.</p>
  <div style="text-align:center; margin: 30px 0;">
    <a href="{{resetLink}}" style="background-color:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;">
      Reset Password
    </a>
  </div>
  <p style="margin:12px 0;">If you did not request this, you can safely ignore this email.</p>
  <p style="color:#555;font-size:14px;">For your security, this link will expire in 24 hours.</p>
  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello,

We received a request to reset your password for your hireflow.example.com account.

Please click the following link to reset your password:
{{resetLink}}

If you didn't request a password reset, you can ignore this email.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['resetLink', 'year']
  },

  EMAIL_OTP: {
    name: 'Email OTP',
    category: 'authentication',
    subject: 'Your hireflow.example.com Verification Code',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Your Verification Code</h2>
  <p>Hello,</p>
  <p>Your one-time verification code for <b>hireflow.example.com</b> is:</p>
  <div style="text-align:center; margin: 24px 0;">
    <span style="font-weight:bold;font-size:32px; letter-spacing:4px; color:#2563eb;">{{otp}}</span>
  </div>
  <p style="margin:12px 0;">Please enter this code in the application to continue.</p>
  <p style="color:#555;font-size:14px;">This code expires in <strong>{{expiryMinutes}} minutes</strong>.</p>
  <p>If you didn't request this code, feel free to ignore this email.</p>
  <hr style="border:none;border-top:1px solid #ececec;margin:24px 0;">
  <p style="color:#999;font-size:12px;">&copy; {{year}} hireflow.example.com</p>
</div>`,
    textContent: `Hello,

Your one-time verification code for hireflow.example.com is: {{otp}}

This code expires in {{expiryMinutes}} minutes.

Enter this code in the app to proceed.

If you didn't request this code, you can ignore this email.

Best regards,
hireflow.example.com Team`,
    allowedVars: ['otp', 'expiryMinutes', 'year']
  },

  ORGANIZATION_JOIN: {
    name: 'Organization Join',
    category: 'organization',
    subject: '{{organizationName}} has invited you to join hireflow.example.com',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:560px; margin:0 auto;">
  <h2 style="color:#2563eb;">You're Invited to Join {{organizationName}} on hireflow.example.com</h2>
  <p>Hello,</p>
  <p><b>{{organizationName}}</b> has invited you to collaborate on hireflow.example.com.</p>
  <p>
    <a href="{{joinLink}}" 
       style="background:#2563eb;color:#fff;padding:12px 28px;border-radius:4px;text-decoration:none;display:inline-block;font-weight:600;margin:24px 0; font-size:16px;">
      Accept Invitation
    </a>
  </p>
  <p>Or copy and paste this link in your browser:</p>
  <p style="word-break:break-all;">
    <a href="{{joinLink}}" style="color:#2563eb;">{{joinLink}}</a>
  </p>
  <p>This invitation will expire in 24 hours.</p>
  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">If you weren't expecting this invitation, you can ignore this email.<br>
  &copy; {{year}} hireflow.example.com</p>
</div>`,
    textContent: `Hello,

You have been invited to join {{organizationName}} on hireflow.example.com.

Click the following link to accept the invitation: {{joinLink}}

If you weren't expecting this invitation, you can safely ignore this email.

This invitation will expire in 24 hours.

Kind regards,
hireflow.example.com Team`,
    allowedVars: ['organizationName', 'joinLink', 'year']
  },

  INTERVIEW_CANDIDATE: {
    name: 'Interview Candidate',
    category: 'interview',
    subject: 'Interview Scheduled - {{title}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:600px; margin:0 auto;">
  <h2 style="color:#2563eb;">Interview Scheduled</h2>
  <p>Hello <strong>{{candidateName}}</strong>,</p>
  <p>We're excited to inform you that your interview has been scheduled!</p>
  
  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Interview Details</h3>
    <p><strong>Title:</strong> {{title}}</p>
    <p><strong>Date:</strong> {{scheduledDate}}</p>
    <p><strong>Time:</strong> {{scheduledTime}}</p>
    <p><strong>Duration:</strong> {{duration}} minutes</p>
    {{meetLink}}
  </div>

  {{description}}

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Important Reminders:</h4>
    <ul style="margin:10px 0; padding-left:20px;">
      <li>Please ensure you're available at the scheduled time</li>
      <li>Have a stable internet connection</li>
      <li>Test your camera and microphone beforehand</li>
      <li>Prepare any questions you might have</li>
    </ul>
  </div>

  <p>If you need to reschedule, please contact us as soon as possible.</p>
  <p>We look forward to speaking with you!</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Hello {{candidateName}},

We're excited to inform you that your interview has been scheduled!

Interview Details:
- Title: {{title}}
- Date: {{scheduledDate}}
- Time: {{scheduledTime}}
- Duration: {{duration}} minutes
- Meeting Link: {{meetLink}}

{{description}}

Please ensure you're available at the scheduled time and have a stable internet connection. If you need to reschedule, please contact us as soon as possible.

We look forward to speaking with you!

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'title', 'scheduledDate', 'scheduledTime', 'duration', 'meetLink', 'description', 'organization', 'year']
  },

  INTERVIEW_PARTICIPANT: {
    name: 'Interview Participant',
    category: 'interview',
    subject: 'Interview Scheduled - {{candidateName}} ({{title}})',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:600px; margin:0 auto;">
  <h2 style="color:#2563eb;">Interview Scheduled - Interviewer</h2>
  <p>Hello,</p>
  <p>You have been scheduled to participate in an interview.</p>
  
  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Interview Details</h3>
    <p><strong>Candidate:</strong> {{candidateName}} (<a href="mailto:{{candidateEmail}}" style="color:#2563eb;">{{candidateEmail}}</a>)</p>
    <p><strong>Title:</strong> {{title}}</p>
    <p><strong>Date:</strong> {{scheduledDate}}</p>
    <p><strong>Time:</strong> {{scheduledTime}}</p>
    <p><strong>Duration:</strong> {{duration}} minutes</p>
    {{meetLink}}
  </div>

  {{description}}

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <h4 style="color:#1e40af; margin-top:0;">Interviewer Reminders:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#252525;">
      <li>Review the candidate's profile beforehand</li>
      <li>Prepare your interview questions</li>
      <li>Join the meeting a few minutes early</li>
      <li>Ensure a quiet environment for the interview</li>
    </ul>
  </div>

  <p>Please mark your calendar and ensure you're available at the scheduled time.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Hello,

You have been scheduled to participate in an interview.

Interview Details:
- Candidate: {{candidateName}} ({{candidateEmail}})
- Title: {{title}}
- Date: {{scheduledDate}}
- Time: {{scheduledTime}}
- Duration: {{duration}} minutes
- Meeting Link: {{meetLink}}

{{description}}

Please mark your calendar and ensure you're available at the scheduled time.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'candidateEmail', 'title', 'scheduledDate', 'scheduledTime', 'duration', 'meetLink', 'description', 'organization', 'year']
  },

  INTERVIEW_RESCHEDULE_CANDIDATE: {
    name: 'Interview Rescheduled - Candidate',
    category: 'interview',
    subject: 'Interview Rescheduled - {{title}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:600px; margin:0 auto;">
  <h2 style="color:#2563eb;">Interview Rescheduled</h2>
  <p>Hello <strong>{{candidateName}}</strong>,</p>
  <p>Your interview has been <strong>rescheduled</strong>. Please find the updated details below:</p>
  
  <div style="background:#eff6ff; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Updated Interview Details</h3>
    <p><strong>Title:</strong> {{title}}</p>
    <p><strong>New Date:</strong> {{newDate}}</p>
    <p><strong>New Time:</strong> {{newTime}}</p>
    <p><strong>Duration:</strong> {{duration}} minutes</p>
    {{meetLink}}
  </div>

  {{description}}

  <p>We apologize for any inconvenience caused and appreciate your understanding.</p>
  <p>We look forward to meeting you on the new schedule!</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Hello {{candidateName}},

We'd like to inform you that your interview has been rescheduled.

Updated Interview Details:
- Title: {{title}}
- New Date: {{newDate}}
- New Time: {{newTime}}
- Duration: {{duration}} minutes
- Meeting Link: {{meetLink}}

{{description}}

We apologize for any inconvenience caused and appreciate your flexibility.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'title', 'newDate', 'newTime', 'duration', 'meetLink', 'description', 'organization', 'year']
  },

  INTERVIEW_RESCHEDULE_PARTICIPANT: {
    name: 'Interview Rescheduled - Participant',
    category: 'interview',
    subject: 'Interview Rescheduled - {{candidateName}} ({{title}})',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:600px; margin:0 auto;">
  <h2 style="color:#2563eb;">Interview Rescheduled - Interviewer</h2>
  <p>Hello,</p>
  <p>The interview you are scheduled to participate in has been <strong>rescheduled</strong>.</p>
  
  <div style="background:#eff6ff; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Updated Interview Details</h3>
    <p><strong>Candidate:</strong> {{candidateName}} (<a href="mailto:{{candidateEmail}}" style="color:#2563eb;">{{candidateEmail}}</a>)</p>
    <p><strong>Title:</strong> {{title}}</p>
    <p><strong>New Date:</strong> {{newDate}}</p>
    <p><strong>New Time:</strong> {{newTime}}</p>
    <p><strong>Duration:</strong> {{duration}} minutes</p>
    {{meetLink}}
  </div>

  {{description}}

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <h4 style="color:#1e40af; margin-top:0;">Interviewer Reminders:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#252525;">
      <li>Update your calendar with the new schedule</li>
      <li>Review the candidate's profile again before the new date</li>
      <li>Be prepared with your interview questions</li>
    </ul>
  </div>

  <p>Please ensure you're available for the updated schedule.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Hello,

The interview you are scheduled to participate in has been rescheduled.

Updated Interview Details:
- Candidate: {{candidateName}} ({{candidateEmail}})
- Title: {{title}}
- New Date: {{newDate}}
- New Time: {{newTime}}
- Duration: {{duration}} minutes
- Meeting Link: {{meetLink}}

{{description}}

Please update your calendar with the new schedule.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'candidateEmail', 'title', 'newDate', 'newTime', 'duration', 'meetLink', 'description', 'organization', 'year']
  },

  PASSWORD_GENERATED: {
    name: 'Password Generated',
    category: 'authentication',
    subject: 'Your hireflow.example.com Account Password Has Been Generated',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Password Generated Successfully</h2>
  <p>Hello {{firstName}},</p>
  <p>A new password has been generated for your <b>hireflow.example.com</b> account by an administrator.</p>
  
  <div style="background-color:#f8f9fa; padding:20px; border-radius:8px; margin:24px 0; text-align:center; border-left:4px solid #2563eb;">
    <p style="margin:0 0 10px 0; font-weight:600; color:#2563eb;">Your new password:</p>
    <div style="font-family:monospace; font-size:18px; font-weight:bold; color:#252525; background:#fff; padding:15px; border-radius:4px; border:1px solid #dee2e6; word-break:break-all;">{{newPassword}}</div>
  </div>
  
  <div style="background-color:#eff6ff; border:1px solid #dbeafe; border-radius:5px; padding:15px; margin:24px 0;">
    <p style="margin:0; color:#1e40af;"><strong>Important Security Notice:</strong> For your account security, we strongly recommend changing this password after your next login.</p>
  </div>
  
  <p style="color:#555; margin:12px 0;">If you have any questions about this password change, please contact your administrator.</p>
  
  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{firstName}},

A new password has been generated for your hireflow.example.com account by an administrator.

Your new password is: {{newPassword}}

For security reasons, we recommend changing this password after your next login.

If you have any questions, please contact your administrator.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['firstName', 'newPassword', 'year']
  },

  USER_CREATED: {
    name: 'User Created',
    category: 'authentication',
    subject: 'Welcome to hireflow.example.com - Your Account Has Been Created',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Welcome to hireflow.example.com!</h2>
  <p>Hello {{firstName}},</p>
  <p>Welcome to <b>hireflow.example.com</b>! Your account has been successfully created{{createdByAdmin}}.</p>
  
  <div style="background-color:#f8f9fa; padding:20px; border-radius:8px; margin:24px 0; border-left:4px solid #2563eb;">
    <h3 style="color:#2563eb; margin-top:0;">Your Login Credentials</h3>
    <p style="margin:8px 0;"><strong>Email:</strong> {{email}}</p>
    <p style="margin:8px 0;"><strong>Password:</strong> 
      <span style="font-family:monospace; font-size:16px; font-weight:bold; color:#252525; background:#fff; padding:8px 12px; border-radius:4px; border:1px solid #dee2e6; word-break:break-all;">{{password}}</span>
    </p>
  </div>
  
  <div style="text-align:center; margin:30px 0;">
    <a href="{{loginUrl}}" 
       style="background-color:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;display:inline-block;">
      Login to Your Account
    </a>
  </div>
  
  <div style="background-color:#eff6ff; border:1px solid #dbeafe; border-radius:5px; padding:15px; margin:24px 0;">
    <p style="margin:0; color:#1e40af;"><strong>Security Recommendation:</strong> For your account security, we strongly recommend changing your password after your first login.</p>
  </div>
  
  <div style="background-color:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Getting Started:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#555;">
      <li>Log in using your credentials above</li>
      <li>Complete your profile setup</li>
      <li>Explore the dashboard and features</li>
      <li>Change your password in account settings</li>
    </ul>
  </div>
  
  <p style="color:#555; margin:12px 0;">If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
  
  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{firstName}},

Welcome to hireflow.example.com! Your account has been successfully created{{createdByAdmin}}.

Your login credentials:
Email: {{email}}
Password: {{password}}

You can now log in to your account at: {{loginUrl}}

For security reasons, we recommend changing your password after your first login.

If you have any questions, please don't hesitate to contact us.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['firstName', 'email', 'password', 'loginUrl', 'createdByAdmin', 'year']
  },

  OFFER_LETTER: {
    name: 'Offer Letter',
    category: 'offer',
    subject: 'Job Offer - {{jobTitle}} at {{organization}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:600px; margin:0 auto;">
  <h2 style="color:#2563eb;">Congratulations! You've Received a Job Offer</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>We are thrilled to extend you an offer to join <strong>{{organization}}</strong> as <strong>{{jobTitle}}</strong>.</p>
  
  <div style="background:#eff6ff; border-left:4px solid #2563eb; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#1e40af; margin-top:0;">Offer Details</h3>
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="padding:8px 0; font-weight:bold; width:40%;">Position:</td>
        <td style="padding:8px 0;">{{jobTitle}}</td>
      </tr>
      <tr style="background:#ffffff;">
        <td style="padding:8px 0; font-weight:bold;">Location:</td>
        <td style="padding:8px 0;">{{jobLocation}}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; font-weight:bold;">Job Type:</td>
        <td style="padding:8px 0;">{{jobType}}</td>
      </tr>
      <tr style="background:#ffffff;">
        <td style="padding:8px 0; font-weight:bold;">Salary:</td>
        <td style="padding:8px 0; color:#2563eb; font-weight:bold;">{{salary}}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; font-weight:bold;">Expected Joining Date:</td>
        <td style="padding:8px 0;">{{joiningDate}}</td>
      </tr>
    </table>
  </div>

  {{jobDescription}}

  {{additionalBenefits}}

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <h4 style="color:#1e40af; margin-top:0;">Important Notice</h4>
    <p style="margin:10px 0; color:#1e40af;">
      <strong>This offer is valid until: {{offerExpiryDate}}</strong><br>
      Please respond by the deadline to secure your position.
    </p>
  </div>

  <div style="background:#f9fafb; padding:20px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <h4 style="color:#2563eb; margin-top:0;">Next Steps</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#252525;">
      <li>Review the offer details carefully</li>
      <li>Ask any questions you may have</li>
      <li>Respond with your acceptance or any concerns</li>
      <li>Prepare for your exciting journey with us!</li>
    </ul>
  </div>

  <p>We are excited about the possibility of you joining our team and look forward to your positive response.</p>
  
  <div style="background:#eff6ff; padding:20px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <h4 style="color:#1e40af; margin-top:0;">Official Documentation</h4>
    <p style="margin:10px 0; color:#252525;">
      You will soon receive the official offer letter from <strong>{{organization}}</strong> with all the formal terms and conditions.
    </p>
  </div>
  
  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  
  <div style="text-align:center; padding:20px 0;">
    <p style="margin:0; font-size:16px; color:#2563eb; font-weight:bold;">
      Welcome to the {{organization}} family!
    </p>
  </div>

  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{contactPerson}}<br>
    <strong>{{organization}}</strong><br>
    {{contactEmail}}
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

Congratulations! We are pleased to extend you an offer to join {{organization}} as {{jobTitle}}.

Job Details:
- Position: {{jobTitle}}
- Location: {{jobLocation}}
- Job Type: {{jobType}}
- Salary: {{salary}}
- Expected Joining Date: {{joiningDate}}

{{jobDescription}}

{{additionalBenefits}}

This offer is valid until {{offerExpiryDate}}. Please let us know your decision by responding to this email or contacting us directly.

You will soon receive the official offer letter from {{organization}} with all the formal terms and conditions for your reference.

We are excited about the possibility of you joining our team and look forward to your positive response.

Best regards,
{{contactPerson}}
{{organization}}
{{contactEmail}}`,
    allowedVars: ['candidateName', 'jobTitle', 'jobDescription', 'jobLocation', 'jobType', 'salary', 'joiningDate', 'organization', 'offerExpiryDate', 'additionalBenefits', 'contactPerson', 'contactEmail', 'year']
  },

  ORG_VERIFICATION_SUCCESS: {
    name: 'Organization Verification Success',
    category: 'organization',
    subject: 'Welcome to hireflow.example.com - {{organizationName}} is now verified!',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Welcome to hireflow.example.com!</h2>
  <p>Hello <strong>{{adminName}}</strong>,</p>
  <p>Congratulations! Your organization <strong>"{{organizationName}}"</strong> has been successfully verified on hireflow.example.com.</p>
  
  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">You now have access to:</h3>
    <ul style="margin:10px 0; padding-left:20px;">
      <li><strong>Advanced AI screening capabilities</strong> - Smart candidate evaluation</li>
      <li><strong>Unlimited job postings</strong> - Scale your hiring without limits</li>
      <li><strong>Comprehensive analytics dashboard</strong> - Track your hiring metrics</li>
      <li><strong>Team collaboration tools</strong> - Work seamlessly with your team</li>
      <li><strong>Priority support</strong> - Get help when you need it</li>
    </ul>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{dashboardLink}}" 
       style="background:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;">
      Access Your Dashboard
    </a>
  </div>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Getting Started Tips:</h4>
    <ol style="margin:10px 0; padding-left:20px;">
      <li>Explore your dashboard and familiarize yourself with the interface</li>
      <li>Set up your team members and assign appropriate roles</li>
      <li>Configure your hiring flow preferences</li>
      <li>Create your first job posting to start attracting candidates</li>
    </ol>
  </div>

  <p>If you have any questions or need assistance, our support team is here to help at <a href="mailto:support@hireflow.example.com" style="color:#2563eb;">support@hireflow.example.com</a>.</p>
  
  <p><strong>Welcome aboard!</strong></p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{adminName}},

Congratulations! Your organization "{{organizationName}}" has been successfully verified on hireflow.example.com.

You can now access all premium features including:
- Advanced AI screening capabilities
- Unlimited job postings
- Comprehensive analytics dashboard
- Team collaboration tools
- Priority support

Get started by visiting your dashboard: {{dashboardLink}}

If you have any questions or need assistance, our support team is here to help at support@hireflow.example.com.

Welcome aboard!

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['organizationName', 'adminName', 'dashboardLink', 'year']
  },

  ORG_CREATION_VERIFICATION: {
    name: 'Organization Creation Verification',
    category: 'organization',
    subject: 'Verify Your Organization - {{organizationName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Almost There!</h2>
  <p>Hello <strong>{{adminName}}</strong>,</p>
  <p>Thank you for creating your organization <strong>"{{organizationName}}"</strong> on hireflow.example.com!</p>
  
  <p>To complete your setup and unlock all premium features, please verify your organization:</p>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{verificationLink}}" 
       style="background:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;">
      Verify Organization
    </a>
  </div>

  <div style="background:#eff6ff; border-left:4px solid #2563eb; padding:15px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Why verify your organization?</h4>
    <ul style="margin:10px 0; padding-left:20px;">
      <li><strong>Access to advanced AI screening tools</strong></li>
      <li><strong>Unlimited job postings</strong></li>
      <li><strong>Team collaboration features</strong></li>
      <li><strong>Analytics and reporting</strong></li>
      <li><strong>Priority customer support</strong></li>
    </ul>
  </div>

  <p style="margin:12px 0;">Or copy and paste this link in your browser:</p>
  <p style="word-break:break-all;">
    <a href="{{verificationLink}}" style="color:#2563eb;">{{verificationLink}}</a>
  </p>
  <p style="color:#555;font-size:14px;">This verification link will expire in 48 hours for security purposes.</p>

  <p>If you didn't create this organization, you can safely ignore this email.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{adminName}},

Thank you for creating your organization "{{organizationName}}" on hireflow.example.com!

To complete your setup and unlock all premium features, please verify your organization by clicking the link below:

{{verificationLink}}

Why verify your organization?
- Access to advanced AI screening tools
- Unlimited job postings
- Team collaboration features
- Analytics and reporting
- Priority customer support

This verification link will expire in 48 hours for security purposes.

If you didn't create this organization, you can safely ignore this email.

Need help? Contact us at support@hireflow.example.com

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['organizationName', 'adminName', 'verificationLink', 'year']
  },

  JOB_CLOSURE: {
    name: 'Job Closure',
    category: 'job',
    subject: 'Job Closed: {{jobTitle}} - Final Summary',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Job Closed</h2>
  <p>Hello,</p>
  <p>The job posting <strong>"{{jobTitle}}"</strong> has been successfully closed.</p>
  
  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Job Summary</h3>
    <p><strong>Job Title:</strong> {{jobTitle}}</p>
    <p><strong>Job ID:</strong> {{jobId}}</p>
    <p><strong>Closed By:</strong> {{closedBy}}</p>
    <p><strong>Closure Date:</strong> {{closureDate}}</p>
    <p><strong>Total Applications:</strong> {{totalApplications}}</p>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{dashboardLink}}" 
       style="background:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;">
      View Job Details
    </a>
  </div>

  <p style="margin:12px 0;">All candidate data and interview records have been preserved for your records and can be accessed in your dashboard.</p>
  <p style="color:#555;font-size:14px;">If this closure was unexpected, please contact support at <a href="mailto:support@hireflow.example.com" style="color:#2563eb;">support@hireflow.example.com</a>.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello,

The job posting "{{jobTitle}}" (ID: {{jobId}}) has been closed.

Job Summary:
- Job Title: {{jobTitle}}
- Closed By: {{closedBy}}
- Closure Date: {{closureDate}}
- Total Applications: {{totalApplications}}

All candidate data and interview records have been preserved for your records and can be accessed in your dashboard: {{dashboardLink}}

If this closure was unexpected, please contact support at support@hireflow.example.com.

Best regards,
{{organizationName}} Team via hireflow.example.com`,
    allowedVars: ['jobTitle', 'jobId', 'closedBy', 'closureDate', 'totalApplications', 'organizationName', 'dashboardLink', 'year']
  },

  JOB_DELETION: {
    name: 'Job Deletion',
    category: 'job',
    subject: 'Job Deleted: {{jobTitle}} - No Access Available',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#d32f2f;">Job Deleted</h2>
  <p style="color:#b71c1c; font-weight:600;">
    <strong>IMPORTANT:</strong> The job posting "{{jobTitle}}" has been permanently deleted from your hireflow.example.com account. There will be no access available to this job anymore.
  </p>
  
  <div style="background:#f8f9fa; border-left:4px solid #d32f2f; padding:20px; margin:20px 0;">
    <h3 style="color:#d32f2f; margin-top:0;">Deletion Details</h3>
    <p><strong>Job Title:</strong> {{jobTitle}}</p>
    <p><strong>Job ID:</strong> {{jobId}}</p>
    <p><strong>Deleted By:</strong> {{deletedBy}}</p>
    <p><strong>Deletion Date:</strong> {{deletionDate}}</p>
    <p><strong>Reason:</strong> {{deletionReason}}</p>
    <p><strong>Applications Lost:</strong> <span style="color:#d32f2f; font-weight:600;">{{totalApplications}}</span></p>
    <p><strong>Interview Records Lost:</strong> <span style="color:#d32f2f; font-weight:600;">{{interviewedCandidates}}</span></p>
  </div>

  <div style="background:#ffebee; border-left:4px solid #d32f2f; padding:15px; margin:20px 0;">
    <p style="color:#b71c1c; margin:0;">
      <strong>Permanent Deletion:</strong> This deletion is permanent and cannot be undone. All associated candidate data and interview records have been permanently removed. There will be no access available to this job anymore.
    </p>
  </div>

  <p style="margin:12px 0;">Please review your team access permissions to prevent unauthorized deletions. Consider implementing approval workflows for job deletions in your organization settings.</p>
  <p style="color:#555;font-size:14px;">If this deletion was unauthorized or accidental, please contact support immediately at <a href="mailto:support@hireflow.example.com" style="color:#d32f2f; font-weight:600;">support@hireflow.example.com</a>.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `IMPORTANT: Job Deletion Notice

The job posting "{{jobTitle}}" (ID: {{jobId}}) has been permanently deleted from your hireflow.example.com account.

Deletion Details:
- Job Title: {{jobTitle}}
- Deleted By: {{deletedBy}}
- Deletion Date: {{deletionDate}}
- Reason: {{deletionReason}}
- Applications Lost: {{totalApplications}}
- Interview Records Lost: {{interviewedCandidates}}

WARNING: This deletion is permanent and cannot be undone. All associated candidate data and interview records have been permanently removed. There will be no access available to this job anymore.

If this deletion was unauthorized or accidental, please contact support immediately at support@hireflow.example.com.

Important: Please review your team access permissions to prevent unauthorized deletions.

Best regards,
{{organizationName}} Team via hireflow.example.com`,
    allowedVars: ['jobTitle', 'jobId', 'deletedBy', 'deletionDate', 'deletionReason', 'totalApplications', 'interviewedCandidates', 'organizationName', 'year']
  },

  LOW_CREDIT_WARNING: {
    name: 'Low Credit Warning',
    category: 'billing',
    subject: 'Low Credits Alert - {{organizationName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#fff3cd; border-left:4px solid #ffc107; padding:15px; margin-bottom:20px;">
    <h2 style="color:#856404; margin:0;">Low Credits Alert</h2>
  </div>
  
  <p>Hello <strong>{{adminName}}</strong>,</p>
  
  <p>This is a friendly reminder that your organization <strong>"{{organizationName}}"</strong> is running low on credits for <strong>{{serviceType}}</strong>.</p>
  
  <div style="background:#f8f9fa; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#333; margin-top:0;">Current Credit Status</h3>
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="padding:8px 0; color:#666;">Service:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{serviceType}}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#666;">Remaining Credits:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600; color:#dc3545;">{{remainingCredits}}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#666;">Total Credits:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{totalCredits}}</td>
      </tr>
      <tr style="border-top:1px solid #dee2e6;">
        <td style="padding:8px 0; color:#666;">Used:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{usagePercentage}}%</td>
      </tr>
    </table>
  </div>

  <div style="background:#eff6ff; border:1px solid #dbeafe; padding:15px; border-radius:5px; margin:20px 0;">
    <p style="margin:0; color:#1e40af;"><strong>Tip:</strong> To ensure uninterrupted service, please consider purchasing additional credits or upgrading your plan.</p>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{upgradeUrl}}" 
       style="background:#2563eb; color:#fff; padding:12px 26px; text-decoration:none; border-radius:5px; font-weight:600; font-size:16px; display:inline-block;">
      Purchase More Credits
    </a>
  </div>

  <p style="color:#666; font-size:14px;">If you have any questions, contact our support team at <a href="mailto:support@hireflow.example.com" style="color:#2563eb;">support@hireflow.example.com</a>.</p>
  
  <hr style="border:none; border-top:1px solid #ececec; margin:30px 0;">
  <p style="color:#999; font-size:12px;">This is an automated notification from hireflow.example.com</p>
  <div style="font-size:13px; color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{adminName}},

This is a friendly reminder that your organization "{{organizationName}}" is running low on credits for {{serviceType}}.

Current Credit Status:
- Service: {{serviceType}}
- Remaining Credits: {{remainingCredits}}
- Total Credits: {{totalCredits}}
- Used: {{usagePercentage}}%

To ensure uninterrupted service, please consider purchasing additional credits or upgrading your plan.

Upgrade now: {{upgradeUrl}}

If you have any questions, contact our support team at support@hireflow.example.com.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['organizationName', 'adminName', 'serviceType', 'remainingCredits', 'threshold', 'totalCredits', 'usagePercentage', 'upgradeUrl', 'year']
  },

  CREDIT_EXHAUSTED: {
    name: 'Credit Exhausted',
    category: 'billing',
    subject: 'Credits Exhausted - {{organizationName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#f8d7da; border-left:4px solid #dc3545; padding:15px; margin-bottom:20px;">
    <h2 style="color:#721c24; margin:0;">Credits Exhausted</h2>
  </div>
  
  <p>Hello <strong>{{adminName}}</strong>,</p>
  
  <p style="color:#dc3545; font-weight:600;">URGENT: Your organization <strong>"{{organizationName}}"</strong> has completely exhausted its credits for <strong>{{serviceType}}</strong>.</p>
  
  <div style="background:#f8d7da; border:1px solid #f5c6cb; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#721c24; margin-top:0;">Service Impact</h3>
    <ul style="color:#721c24; margin:10px 0;">
      <li><strong>{{serviceType}}</strong> services are now paused</li>
      <li>New candidates cannot be processed</li>
      <li>Existing workflows may be affected</li>
    </ul>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{upgradeUrl}}" 
       style="background:#dc3545; color:#fff; padding:12px 26px; text-decoration:none; border-radius:5px; font-weight:600; font-size:16px; display:inline-block;">
      Purchase Credits Now
    </a>
  </div>

  <p style="color:#666; font-size:14px;">Need help? Contact <a href="mailto:support@hireflow.example.com" style="color:#2563eb;">support@hireflow.example.com</a></p>
  
  <hr style="border:none; border-top:1px solid #ececec; margin:30px 0;">
  <p style="color:#999; font-size:12px;">This is an automated notification from hireflow.example.com</p>
  <div style="font-size:13px; color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{adminName}},

URGENT: Your organization "{{organizationName}}" has completely exhausted its credits for {{serviceType}}.

Service Impact:
- {{serviceType}} services are now paused
- New candidates cannot be processed
- Existing workflows may be affected

To restore service immediately, please purchase additional credits:
{{upgradeUrl}}

Need help? Contact support@hireflow.example.com

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['organizationName', 'adminName', 'serviceType', 'upgradeUrl', 'year']
  },

  SUBSCRIPTION_EXPIRY_WARNING: {
    name: 'Subscription Expiry Warning',
    category: 'billing',
    subject: 'Subscription Expires Soon - {{organizationName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:{{urgencyBg}}; border-left:4px solid {{urgencyColor}}; padding:15px; margin-bottom:20px;">
    <h2 style="color:{{urgencyColor}}; margin:0;">{{urgencyTitle}}</h2>
  </div>
  
  <p>Hello <strong>{{adminName}}</strong>,</p>
  
  <p>Your hireflow.example.com subscription for <strong>"{{organizationName}}"</strong> is expiring soon.</p>
  
  <div style="background:#f8f9fa; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#333; margin-top:0;">Subscription Details</h3>
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="padding:8px 0; color:#666;">Plan:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{currentPlan}}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#666;">Expiry Date:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{expiryDateFormatted}}</td>
      </tr>
      <tr style="border-top:1px solid #dee2e6;">
        <td style="padding:8px 0; color:#666;">Days Remaining:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600; color:{{urgencyColor}};">{{daysRemaining}} {{daysLabel}}</td>
      </tr>
    </table>
  </div>

  <div style="background:{{urgencyBg}}; border:1px solid {{urgencyColor}}; padding:15px; border-radius:5px; margin:20px 0;">
    <p style="margin:0; color:{{urgencyTextColor}}">
      <strong>{{urgencyIcon}}</strong> 
      {{urgencyMessage}}
    </p>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{renewalUrl}}" 
       style="background:{{urgencyColor}}; color:#fff; padding:12px 26px; text-decoration:none; border-radius:5px; font-weight:600; font-size:16px; display:inline-block;">
      {{renewalButtonText}}
    </a>
  </div>

  <p style="color:#666; font-size:14px;">If you have any questions, contact <a href="mailto:support@hireflow.example.com" style="color:#2563eb;">support@hireflow.example.com</a></p>
  
  <hr style="border:none; border-top:1px solid #ececec; margin:30px 0;">
  <p style="color:#999; font-size:12px;">This is an automated notification from hireflow.example.com</p>
  <div style="font-size:13px; color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{adminName}},

Your hireflow.example.com subscription for "{{organizationName}}" is expiring soon.

Subscription Details:
- Plan: {{currentPlan}}
- Expiry Date: {{expiryDateFormatted}}
- Days Remaining: {{daysRemaining}}

To avoid service interruption, please renew your subscription before the expiry date.

Renew now: {{renewalUrl}}

If you have any questions, contact support@hireflow.example.com

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['organizationName', 'adminName', 'daysRemaining', 'daysLabel', 'expiryDate', 'currentPlan', 'renewalUrl', 'urgency', 'urgencyBg', 'urgencyColor', 'urgencyTextColor', 'urgencyTitle', 'urgencyIcon', 'urgencyMessage', 'renewalButtonText', 'expiryDateFormatted', 'year']
  },

  SUBSCRIPTION_EXPIRED: {
    name: 'Subscription Expired',
    category: 'billing',
    subject: 'Subscription Expired - {{organizationName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#f8d7da; border-left:4px solid #dc3545; padding:15px; margin-bottom:20px;">
    <h2 style="color:#721c24; margin:0;">Subscription Expired</h2>
  </div>
  
  <p>Hello <strong>{{adminName}}</strong>,</p>
  
  <p>Your hireflow.example.com subscription for <strong>"{{organizationName}}"</strong> has <strong>expired</strong>.</p>
  
  <div style="background:#f8f9fa; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#333; margin-top:0;">Subscription Details</h3>
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="padding:8px 0; color:#666;">Plan:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{currentPlan}}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#666;">Expired On:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600; color:#dc3545;">{{expiryDateFormatted}}</td>
      </tr>
    </table>
  </div>

  <div style="background:#f8d7da; border:1px solid #f5c6cb; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#721c24; margin-top:0;">Service Impact</h3>
    <ul style="color:#721c24; margin:10px 0;">
      <li>AI screening features are now limited</li>
      <li>New job postings may be restricted</li>
      <li>Advanced analytics are unavailable</li>
    </ul>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{renewalUrl}}" 
       style="background:#dc3545; color:#fff; padding:12px 26px; text-decoration:none; border-radius:5px; font-weight:600; font-size:16px; display:inline-block;">
      Renew Subscription Now
    </a>
  </div>

  <p style="color:#666; font-size:14px;">Need help? Contact <a href="mailto:support@hireflow.example.com" style="color:#2563eb;">support@hireflow.example.com</a></p>
  
  <hr style="border:none; border-top:1px solid #ececec; margin:30px 0;">
  <p style="color:#999; font-size:12px;">This is an automated notification from hireflow.example.com</p>
  <div style="font-size:13px; color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{adminName}},

Your hireflow.example.com subscription for "{{organizationName}}" has expired.

Subscription Details:
- Plan: {{currentPlan}}
- Expired On: {{expiryDateFormatted}}

Service Impact:
- AI screening features are now limited
- New job postings may be restricted
- Advanced analytics are unavailable

To restore full access, please renew your subscription:
{{renewalUrl}}

Need help? Contact support@hireflow.example.com

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['organizationName', 'adminName', 'expiryDate', 'currentPlan', 'renewalUrl', 'expiryDateFormatted', 'year']
  },

  INTERVIEW_CANCELLED: {
    name: 'Interview Cancelled',
    category: 'interview',
    subject: 'Interview Cancelled - {{title}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:600px; margin:0 auto;">
  <h2 style="color:#E24A4A;">Interview Cancelled</h2>
  <p>Hello <strong>{{candidateName}}</strong>,</p>
  <p>We regret to inform you that your interview has been <strong>cancelled</strong>.</p>

  <div style="background:#fff0f0; border-left:4px solid #E24A4A; padding:20px; margin:20px 0;">
    <h3 style="color:#E24A4A; margin-top:0;">Cancelled Interview Details</h3>
    <p><strong>Title:</strong> {{title}}</p>
    <p><strong>Originally Scheduled:</strong> {{scheduledDate}} at {{scheduledTime}}</p>
    <p><strong>Platform:</strong> {{platform}}</p>
    {{reason}}
  </div>

  <p>We apologize for any inconvenience caused. Our team may reach out to reschedule at a more convenient time.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Hello {{candidateName}},

We regret to inform you that your interview "{{title}}" has been cancelled.

Originally Scheduled: {{scheduledDate}} at {{scheduledTime}}
Platform: {{platform}}
{{reason}}

We apologize for any inconvenience caused.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'title', 'scheduledDate', 'scheduledTime', 'platform', 'reason', 'organization', 'year']
  },

  INTERVIEW_REMINDER: {
    name: 'Interview Reminder',
    category: 'interview',
    subject: 'Interview Reminder - {{title}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:600px; margin:0 auto;">
  <h2 style="color:#2563eb;">Interview Reminder</h2>
  <p>Hello <strong>{{candidateName}}</strong>,</p>
  <p>This is a friendly reminder that your interview is coming up soon.</p>

  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Interview Details</h3>
    <p><strong>Title:</strong> {{title}}</p>
    <p><strong>Date:</strong> {{scheduledDate}}</p>
    <p><strong>Time:</strong> {{scheduledTime}}</p>
    <p><strong>Duration:</strong> {{duration}} minutes</p>
    {{meetLink}}
  </div>

  <div style="background:#fff3cd; border-left:4px solid #ffc107; padding:15px; margin:20px 0;">
    <h4 style="color:#856404; margin-top:0;">Important Reminders:</h4>
    <ul style="margin:10px 0; padding-left:20px;">
      <li>Ensure you're available at the scheduled time</li>
      <li>Have a stable internet connection</li>
      <li>Test your camera and microphone beforehand</li>
      <li>Prepare any questions you might have</li>
    </ul>
  </div>

  <p>We look forward to speaking with you!</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Hello {{candidateName}},

This is a friendly reminder that your interview is coming up soon.

Interview Details:
- Title: {{title}}
- Date: {{scheduledDate}}
- Time: {{scheduledTime}}
- Duration: {{duration}} minutes
- Meeting Link: {{meetLink}}

Please ensure you're available at the scheduled time and have a stable internet connection.

We look forward to speaking with you!

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'title', 'scheduledDate', 'scheduledTime', 'duration', 'meetLink', 'organization', 'year']
  },

  JOB_POSTED: {
    name: 'Job Posted',
    category: 'job',
    subject: 'Job Posted Successfully - {{jobTitle}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Job Posted Successfully</h2>
  <p>Hello <strong>{{userName}}</strong>,</p>
  <p>Your job posting for <strong>{{jobTitle}}</strong> has been published on hireflow.example.com.</p>

  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Job Details</h3>
    <p><strong>Title:</strong> {{jobTitle}}</p>
    <p><strong>Location:</strong> {{location}}</p>
  </div>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Next Steps:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#555;">
      <li>Candidates can now apply to your job posting</li>
      <li>Review applications as they come in</li>
      <li>Schedule interviews with shortlisted candidates</li>
    </ul>
  </div>

  <p>You can manage your job posting and track applications from your dashboard.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{userName}},

Your job posting for "{{jobTitle}}" has been published on hireflow.example.com.

Job Details:
- Title: {{jobTitle}}
- Location: {{location}}

Candidates can now apply to your job posting. Review applications as they come in and schedule interviews with shortlisted candidates.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['userName', 'jobTitle', 'location', 'year']
  },

  WELCOME: {
    name: 'Welcome',
    category: 'authentication',
    subject: 'Welcome to hireflow.example.com!',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Welcome to hireflow.example.com!</h2>
  <p>Hello <strong>{{userName}}</strong>,</p>
  <p>We're excited to have you on board! Your hireflow.example.com account is ready to go.</p>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{dashboardUrl}}" style="background-color:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;">
      Get Started
    </a>
  </div>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Getting Started:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#555;">
      <li>Complete your profile setup</li>
      <li>Explore the dashboard and features</li>
      <li>Create your first job posting</li>
      <li>Set up your team members</li>
    </ul>
  </div>

  <p>If you have any questions, our support team is here to help at <a href="mailto:support@hireflow.example.com" style="color:#2563eb;">support@hireflow.example.com</a>.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">Need help? Contact us at support@hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{userName}},

Welcome to hireflow.example.com! Your account is ready to go.

Get started by visiting your dashboard: {{dashboardUrl}}

Getting Started:
- Complete your profile setup
- Explore the dashboard and features
- Create your first job posting
- Set up your team members

If you have any questions, contact us at support@hireflow.example.com.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['userName', 'dashboardUrl', 'year']
  },

  SUBSCRIPTION_RENEWED: {
    name: 'Subscription Renewed',
    category: 'billing',
    subject: 'Subscription Renewed - {{organizationName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#d4edda; border-left:4px solid #28a745; padding:15px; margin-bottom:20px;">
    <h2 style="color:#155724; margin:0;">Subscription Renewed!</h2>
  </div>

  <p>Hello <strong>{{adminName}}</strong>,</p>
  <p>Great news! Your hireflow.example.com subscription for <strong>"{{organizationName}}"</strong> has been successfully renewed.</p>

  <div style="background:#f8f9fa; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#333; margin-top:0;">Subscription Details</h3>
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="padding:8px 0; color:#666;">Plan:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{planName}}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#666;">Next Billing Date:</td>
        <td style="padding:8px 0; text-align:right; font-weight:600;">{{nextBillingDate}}</td>
      </tr>
    </table>
  </div>

  <p>Your access to all hireflow.example.com features continues uninterrupted. Thank you for your continued trust in our platform.</p>

  <hr style="border:none; border-top:1px solid #ececec; margin:30px 0;">
  <p style="color:#999; font-size:12px;">This is an automated notification from hireflow.example.com</p>
  <div style="font-size:13px; color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Hello {{adminName}},

Great news! Your hireflow.example.com subscription for "{{organizationName}}" has been successfully renewed.

Subscription Details:
- Plan: {{planName}}
- Next Billing Date: {{nextBillingDate}}

Your access to all hireflow.example.com features continues uninterrupted.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['organizationName', 'adminName', 'planName', 'nextBillingDate', 'year']
  },

  OFFER_ACCEPTED: {
    name: 'Offer Accepted',
    category: 'offer',
    subject: 'Offer Accepted - {{candidateName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#d4edda; border-left:4px solid #28a745; padding:15px; margin-bottom:20px;">
    <h2 style="color:#155724; margin:0;">Offer Accepted!</h2>
  </div>

  <p>Congratulations! <strong>{{candidateName}}</strong> has accepted the offer for the <strong>{{jobTitle}}</strong> position.</p>

  <div style="background:#f8f9fa; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#333; margin-top:0;">Offer Details</h3>
    <p><strong>Candidate:</strong> {{candidateName}}</p>
    <p><strong>Position:</strong> {{jobTitle}}</p>
    {{joiningDate}}
  </div>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <h4 style="color:#1e40af; margin-top:0;">Next Steps:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#252525;">
      <li>Begin the onboarding process</li>
      <li>Send welcome materials and documentation</li>
      <li>Set up the new hire's accounts and access</li>
    </ul>
  </div>

  <hr style="border:none; border-top:1px solid #ececec; margin:30px 0;">
  <p style="color:#999;font-size:12px;">This is an automated notification from hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `Congratulations! {{candidateName}} has accepted the offer for the {{jobTitle}} position.

Offer Details:
- Candidate: {{candidateName}}
- Position: {{jobTitle}}

Next Steps:
- Begin the onboarding process
- Send welcome materials and documentation
- Set up the new hire's accounts and access

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['candidateName', 'jobTitle', 'joiningDate', 'year']
  },

  OFFER_DECLINED: {
    name: 'Offer Declined',
    category: 'offer',
    subject: 'Offer Declined - {{candidateName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#fff3cd; border-left:4px solid #ffc107; padding:15px; margin-bottom:20px;">
    <h2 style="color:#856404; margin:0;">Offer Declined</h2>
  </div>

  <p><strong>{{candidateName}}</strong> has declined the offer for the <strong>{{jobTitle}}</strong> position.</p>

  <div style="background:#f8f9fa; padding:20px; margin:20px 0; border-radius:5px;">
    <h3 style="color:#333; margin-top:0;">Offer Details</h3>
    <p><strong>Candidate:</strong> {{candidateName}}</p>
    <p><strong>Position:</strong> {{jobTitle}}</p>
  </div>

  <p>We will keep their profile on file for future opportunities. You may want to review other candidates or repost the position.</p>

  <hr style="border:none; border-top:1px solid #ececec; margin:30px 0;">
  <p style="color:#999;font-size:12px;">This is an automated notification from hireflow.example.com</p>
  <div style="font-size:13px;color:#aaa;">&copy; {{year}} hireflow.example.com</div>
</div>`,
    textContent: `{{candidateName}} has declined the offer for the {{jobTitle}} position.

We will keep their profile on file for future opportunities.

Best regards,
The hireflow.example.com Team`,
    allowedVars: ['candidateName', 'jobTitle', 'year']
  },

  APPLICATION_RECEIVED: {
    name: 'Application Received',
    category: 'application',
    subject: 'Application Received - {{jobTitle}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Application Received</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>Thank you for applying for the <strong>{{jobTitle}}</strong> position at <strong>{{organization}}</strong>.</p>

  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Application Details</h3>
    <p><strong>Position:</strong> {{jobTitle}}</p>
    <p><strong>Organization:</strong> {{organization}}</p>
  </div>

  <p>We have received your application and will review it shortly. Our team will get back to you with updates on the next steps.</p>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">What to Expect:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#555;">
      <li>Our team will review your application</li>
      <li>If shortlisted, you'll be contacted for further steps</li>
      <li>You may receive screening or assessment invitations</li>
    </ul>
  </div>

  <p>We appreciate your interest in joining our team!</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

Thank you for applying for the {{jobTitle}} position at {{organization}}.

We have received your application and will review it shortly. Our team will get back to you with updates on the next steps.

We appreciate your interest in joining our team!

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'jobTitle', 'organization', 'year']
  },

  APPLICATION_REJECTED: {
    name: 'Application Rejected',
    category: 'application',
    subject: 'Application Update - {{jobTitle}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Application Update</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>Thank you for your interest in the <strong>{{jobTitle}}</strong> position at <strong>{{organization}}</strong>.</p>

  <p>After careful consideration, we have decided to move forward with other candidates whose qualifications more closely match our current needs.</p>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <p style="margin:0; color:#1e40af;">We will keep your resume on file for future opportunities that may be a better fit for your skills and experience.</p>
  </div>

  <p>We appreciate your interest in joining our team and wish you the best in your job search.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

Thank you for your interest in the {{jobTitle}} position at {{organization}}.

After careful consideration, we have decided to move forward with other candidates whose qualifications more closely match our current needs.

We will keep your resume on file for future opportunities.

We appreciate your interest and wish you the best in your job search.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'jobTitle', 'organization', 'year']
  },

  SCREENING_SCHEDULED: {
    name: 'Screening Scheduled',
    category: 'screening',
    subject: 'Screening Call Scheduled - {{screeningType}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Screening Call Scheduled</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>We would like to schedule a screening call with you as part of our hiring process at <strong>{{organization}}</strong>.</p>

  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Screening Details</h3>
    <p><strong>Type:</strong> {{screeningType}}</p>
    <p><strong>Date:</strong> {{scheduledDate}}</p>
    <p><strong>Time:</strong> {{scheduledTime}}</p>
  </div>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Tips:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#555;">
      <li>Ensure you're available at the scheduled time</li>
      <li>Have a stable internet or phone connection</li>
      <li>Prepare any questions you might have</li>
    </ul>
  </div>

  <p>We look forward to speaking with you!</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

We would like to schedule a screening call with you as part of our hiring process at {{organization}}.

Screening Details:
- Type: {{screeningType}}
- Date: {{scheduledDate}}
- Time: {{scheduledTime}}

We look forward to speaking with you!

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'screeningType', 'scheduledDate', 'scheduledTime', 'organization', 'year']
  },

  SCREENING_RESCHEDULED: {
    name: 'Screening Rescheduled',
    category: 'screening',
    subject: 'Screening Call Rescheduled - {{screeningType}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Screening Call Rescheduled</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>Your screening call has been <strong>rescheduled</strong>. Please find the updated details below.</p>

  <div style="background:#eff6ff; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Updated Screening Details</h3>
    <p><strong>Type:</strong> {{screeningType}}</p>
    <p><strong>New Date:</strong> {{scheduledDate}}</p>
    <p><strong>New Time:</strong> {{scheduledTime}}</p>
  </div>

  <p>We apologize for any inconvenience caused and appreciate your understanding.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

Your screening call has been rescheduled.

Updated Screening Details:
- Type: {{screeningType}}
- New Date: {{scheduledDate}}
- New Time: {{scheduledTime}}

We apologize for any inconvenience caused.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'screeningType', 'scheduledDate', 'scheduledTime', 'organization', 'year']
  },

  SCREENING_CANCELLED: {
    name: 'Screening Cancelled',
    category: 'screening',
    subject: 'Screening Call Cancelled - {{screeningType}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#E24A4A;">Screening Call Cancelled</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>We regret to inform you that your screening call has been <strong>cancelled</strong>.</p>

  <div style="background:#fff0f0; border-left:4px solid #E24A4A; padding:20px; margin:20px 0;">
    <h3 style="color:#E24A4A; margin-top:0;">Cancelled Screening Details</h3>
    <p><strong>Type:</strong> {{screeningType}}</p>
    <p><strong>Originally Scheduled:</strong> {{scheduledDate}} at {{scheduledTime}}</p>
  </div>

  <p>We apologize for any inconvenience caused. Our team may reach out to reschedule at a more convenient time.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

We regret to inform you that your screening call has been cancelled.

Cancelled Screening Details:
- Type: {{screeningType}}
- Originally Scheduled: {{scheduledDate}} at {{scheduledTime}}

We apologize for any inconvenience caused.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'screeningType', 'scheduledDate', 'scheduledTime', 'organization', 'year']
  },

  SCREENING_COMPLETED: {
    name: 'Screening Completed',
    category: 'screening',
    subject: 'Screening Call Completed',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#d4edda; border-left:4px solid #28a745; padding:15px; margin-bottom:20px;">
    <h2 style="color:#155724; margin:0;">Screening Completed</h2>
  </div>

  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>Your screening call with <strong>{{organization}}</strong> has been completed. Thank you for your time and participation.</p>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <p style="margin:0; color:#1e40af;">Our team will review the results and follow up with you regarding the next steps in the hiring process.</p>
  </div>

  <p>We appreciate your interest in joining our team!</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

Your screening call with {{organization}} has been completed. Thank you for your time and participation.

Our team will review the results and follow up with you regarding the next steps.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'organization', 'year']
  },

  ASSESSMENT_INVITATION: {
    name: 'Assessment Invitation',
    category: 'assessment',
    subject: 'Assessment Invitation - {{assessmentName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Assessment Invitation</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>As part of the hiring process at <strong>{{organization}}</strong>, we would like you to complete an assessment.</p>

  <div style="background:#f8f9fa; border-left:4px solid #2563eb; padding:20px; margin:20px 0;">
    <h3 style="color:#2563eb; margin-top:0;">Assessment Details</h3>
    <p><strong>Assessment:</strong> {{assessmentName}}</p>
    <p><strong>Deadline:</strong> {{deadline}}</p>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{assessmentLink}}" style="background-color:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;">
      Start Assessment
    </a>
  </div>

  <p style="color:#555;font-size:14px;">Or copy and paste this link in your browser:</p>
  <p style="word-break:break-all;"><a href="{{assessmentLink}}" style="color:#2563eb;">{{assessmentLink}}</a></p>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0;">
    <h4 style="color:#2563eb; margin-top:0;">Important:</h4>
    <ul style="margin:10px 0; padding-left:20px; color:#555;">
      <li>Complete the assessment before the deadline</li>
      <li>Ensure a stable internet connection</li>
      <li>You can only attempt the assessment once</li>
    </ul>
  </div>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

As part of the hiring process at {{organization}}, we would like you to complete an assessment.

Assessment Details:
- Assessment: {{assessmentName}}
- Deadline: {{deadline}}

Start the assessment: {{assessmentLink}}

Please complete it before the deadline.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'assessmentName', 'assessmentLink', 'deadline', 'organization', 'year']
  },

  ASSESSMENT_REMINDER: {
    name: 'Assessment Reminder',
    category: 'assessment',
    subject: 'Assessment Reminder - {{assessmentName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <h2 style="color:#2563eb;">Assessment Reminder</h2>
  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>This is a friendly reminder that you have a pending assessment from <strong>{{organization}}</strong>.</p>

  <div style="background:#fff3cd; border-left:4px solid #ffc107; padding:20px; margin:20px 0;">
    <h3 style="color:#856404; margin-top:0;">Assessment Details</h3>
    <p><strong>Assessment:</strong> {{assessmentName}}</p>
    <p><strong>Deadline:</strong> {{deadline}}</p>
  </div>

  <div style="text-align:center; margin:30px 0;">
    <a href="{{assessmentLink}}" style="background-color:#2563eb;color:#fff;padding:12px 26px;text-decoration:none;border-radius:5px;font-weight:600;font-size:16px;">
      Start Assessment
    </a>
  </div>

  <p style="color:#555;font-size:14px;">Please complete the assessment before the deadline to avoid missing the opportunity.</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

This is a friendly reminder that you have a pending assessment from {{organization}}.

Assessment Details:
- Assessment: {{assessmentName}}
- Deadline: {{deadline}}

Start the assessment: {{assessmentLink}}

Please complete it before the deadline.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'assessmentName', 'assessmentLink', 'deadline', 'organization', 'year']
  },

  ASSESSMENT_COMPLETED: {
    name: 'Assessment Completed',
    category: 'assessment',
    subject: 'Assessment Completed - {{assessmentName}}',
    htmlContent: `<div style="font-family:'Segoe UI', Arial, sans-serif; color:#252525; max-width:540px; margin:0 auto;">
  <div style="background:#d4edda; border-left:4px solid #28a745; padding:15px; margin-bottom:20px;">
    <h2 style="color:#155724; margin:0;">Assessment Completed</h2>
  </div>

  <p>Dear <strong>{{candidateName}}</strong>,</p>
  <p>Thank you for completing the <strong>{{assessmentName}}</strong> assessment. Your responses have been recorded.</p>

  <div style="background:#eff6ff; padding:15px; border-radius:5px; margin:20px 0; border-left:4px solid #2563eb;">
    <p style="margin:0; color:#1e40af;">Our team will review your results and follow up with you regarding the next steps in the hiring process.</p>
  </div>

  <p>We appreciate your time and effort!</p>

  <hr style="border:none;border-top:1px solid #ececec;margin:30px 0;">
  <p style="color:#999;font-size:12px;">
    Best regards,<br>
    {{organization}} Team<br>
    &copy; {{year}} {{organization}}
  </p>
</div>`,
    textContent: `Dear {{candidateName}},

Thank you for completing the {{assessmentName}} assessment. Your responses have been recorded.

Our team will review your results and follow up with you regarding the next steps.

Best regards,
{{organization}} Team`,
    allowedVars: ['candidateName', 'assessmentName', 'organization', 'year']
  }
};

export default DEFAULT_EMAIL_TEMPLATES;

export function getDefaultTemplate(templateKey) {
  return DEFAULT_EMAIL_TEMPLATES[templateKey] || null;
}

export function getDefaultTemplateByCategory(category) {
  return Object.values(DEFAULT_EMAIL_TEMPLATES).filter(
    template => template.category === category
  );
}

export function getAllDefaultTemplates() {
  return DEFAULT_EMAIL_TEMPLATES;
}

export function getTemplateKeys() {
  return Object.keys(DEFAULT_EMAIL_TEMPLATES);
}
