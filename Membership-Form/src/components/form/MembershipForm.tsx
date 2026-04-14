

const MAX_FILE_BYTES = 200 * 1024;

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

async function callEdgeFunction<T>(name: string, body: unknown): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Request failed.");
  return data as T;
}

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) { resolve(); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load payment SDK. Please check your connection."));
    document.body.appendChild(script);
  });
}

const membershipSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required."),
  email: z.string().trim().email("Enter a valid email."),
  motherName: z.string().trim().min(1, "Mother's name is required."),
  fatherName: z.string().trim().min(1, "Father's name is required."),
  dob: z.string().trim().min(1, "Date of birth is required."),
  blood: z.string().trim().min(1, "Blood group is required."),
  house: z.string().trim().min(1, "House number is required."),
  gender: z.string().trim().min(1, "Gender is required."),
  address: z.string().trim().min(1, "Address is required."),
  joinYear: z.coerce.number().min(2000, "Join year is invalid.").max(2100, "Join year is invalid."),
  examName: z.string().trim().min(1, "Entrance exam is required."),
  college: z.string().trim().min(1, "College is required."),
  course: z.string().trim().min(1, "Course and branch are required."),
  duration: z.string().trim().min(1, "Course duration is required."),
  remarks: z.string().trim().optional(),
  lastSem: z.string().trim().min(1, "Last semester result is required."),
  twelfth: z.string().trim().min(1, "12th board/equivalent result is required."),
  tenth: z.string().trim().min(1, "10th board/equivalent result is required."),
  candPhone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid candidate contact number."),

  parentPhone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid parent contact number."),
  


  agreement: z.boolean().refine((v) => v, { message: "Please accept the agreement to continue." }),
});

type MembershipFormData = z.infer<typeof membershipSchema>;
type FileKey = "file1" | "file2" | "file3";
type FileState = { file: File | null; error: string };

const fileConfig: { key: FileKey; icon: string; title: string; subtitle: string }[] = [
  { key: "file1", icon: "📄", title: "College ID / Fee Receipt / Bonafide Certificate", subtitle: "Upload 1 file (PDF/JPG/PNG). Max 200 KB." },
  { key: "file2", icon: "🖼️", title: "Recent Passport Size Photo", subtitle: "Upload 1 file (PDF/JPG/PNG). Max 200 KB." },
  { key: "file3", icon: "✍️", title: "Full Signature of Applicant", subtitle: "Upload 1 file (PDF/JPG/PNG). Max 200 KB." },
];

const emptyFileState: Record<FileKey, FileState> = {
  file1: { file: null, error: "" },
  file2: { file: null, error: "" },
  file3: { file: null, error: "" },
};

const fieldLabels: Record<string, string> = {
  fullName: "Full Name",
  email: "Email Address",
  motherName: "Mother's Name",
  fatherName: "Father's Name",
  dob: "Date of Birth",
  blood: "Blood Group",
  house: "House No.",
  gender: "Gender",
  address: "Permanent Address",
  joinYear: "Year of Joining",
  examName: "Entrance Exam",
  college: "College",
  course: "Course & Branch",
  duration: "Course Duration",
  lastSem: "Last Semester Result",
  twelfth: "12th Board Result",
  tenth: "10th Board Result",
  candPhone: "Candidate Contact No.",
  parentPhone: "Parent Contact No.",
};

const fileLabels: Record<FileKey, string> = {
  file1: "College ID / Fee Receipt",
  file2: "Passport Size Photo",
  file3: "Signature",
};

/* ---------- helper sub-components ---------- */

function DetailRow({ label, value }: { label: string; value: string | number | undefined | null }) {
  if (!value && value !== 0) return null;
  return (
    <div className="detail-row">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
}

/* ============================================================ */
/*  MAIN COMPONENT                                              */
/* ============================================================ */

function MembershipForm() {
  const [documents, setDocuments] = useState<Record<FileKey, FileState>>(emptyFileState);
  const [isSuccess, setIsSuccess] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");

  /* modal / processing states */
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmedData, setConfirmedData] = useState<MembershipFormData | null>(null);
  const [showValidationSummary, setShowValidationSummary] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);

  const { register, trigger, getValues, watch, formState: { errors, isValid } } =
    useForm<MembershipFormData>({
      resolver: zodResolver(membershipSchema),
      mode: "onChange",
      defaultValues: {
        fullName: "", email: "", motherName: "", fatherName: "",
        dob: "", blood: "", house: "", gender: "", address: "",
        joinYear: 2025, examName: "", college: "", course: "",
        duration: "", remarks: "", lastSem: "", twelfth: "",
        tenth: "", candPhone: "", parentPhone: "", agreement: false,
      },
    });

  /* ---------- file handler ---------- */
  const handleFileChange = (key: FileKey, selectedFile: File | null) => {
    setDocuments((prev) => {
      if (!selectedFile) return { ...prev, [key]: { file: null, error: "This file is required." } };
      if (selectedFile.size > MAX_FILE_BYTES) return { ...prev, [key]: { file: null, error: "File too large (max 200 KB)." } };
      return { ...prev, [key]: { file: selectedFile, error: "" } };
    });
  };

  const allDocumentsValid = useMemo(
    () => Object.values(documents).every((d) => d.file && !d.error),
    [documents]
  );

  const agreementChecked = watch("agreement");

  /* ---------- effects ---------- */
  // Warn before unload during payment
  useEffect(() => {
    if (!isPaymentProcessing) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isPaymentProcessing]);

  // Escape closes modal
  useEffect(() => {
    if (!showConfirm) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setShowConfirm(false); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [showConfirm]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = (showConfirm || isPaymentProcessing) ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [showConfirm, isPaymentProcessing]);

  /* ---------- proceed click ---------- */
  const handleProceedClick = async () => {
    const valid = await trigger();
    setShowValidationSummary(true);

    if (!valid || !allDocumentsValid || !agreementChecked) {
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(".field.invalid input, .field.invalid select, .field.invalid textarea");
        if (el) { el.closest(".field")!.scrollIntoView({ behavior: "smooth", block: "center" }); }
        else if (!allDocumentsValid) {
          document.querySelector(".upload-wrap")?.scrollIntoView({ behavior: "smooth", block: "center" });
        } else if (!agreementChecked) {
          document.querySelector(".agree")?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
      return;
    }

    setConfirmedData(getValues());
    setShowConfirm(true);
  };

  /* ---------- pay now ---------- */
  const onPayNow = async () => {
    if (!confirmedData) return;
    setShowConfirm(false);
    setIsPaymentProcessing(true);
    setPaymentError(null);
    const data = confirmedData;

    try {
      const order = await callEdgeFunction<{
        payment_id: number; application_id: number; order_id: string;
        amount: number; currency: string; key_id: string; receipt_number: string;
      }>("create-order", {
        full_name: data.fullName, email: data.email, customer_phone: data.candPhone,
        mother_name: data.motherName, father_name: data.fatherName, date_of_birth: data.dob,
        blood_group: data.blood, house_number: data.house, gender: data.gender,
        address: data.address, join_year: data.joinYear, exam_name: data.examName,
        college: data.college, course: data.course, course_duration: data.duration,
        remarks: data.remarks ?? null, last_semester_result: data.lastSem,
        twelfth_result: data.twelfth, tenth_result: data.tenth, parent_phone: data.parentPhone,
      });

      await loadRazorpayScript();

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: order.key_id, amount: order.amount, currency: order.currency,
          name: "Navprayas", description: "Membership Fee – Rs 100",
          order_id: order.order_id,
          prefill: { name: data.fullName, email: data.email, contact: data.candPhone },
          theme: { color: "#4D58D8" },
          modal: { ondismiss: () => reject(new Error("cancelled")) },
          handler: async (response) => {
            try {
              await callEdgeFunction("verify-payment", {
                payment_id: order.payment_id, application_id: order.application_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });

              const { upload_urls } = await callEdgeFunction<{
                upload_urls: Record<string, { signed_url: string; token: string; path: string }>;
              }>("get-upload-urls", { application_id: order.application_id, payment_id: order.payment_id });

              const docTypeMap: Record<FileKey, "college_id" | "passport_photo" | "signature"> = {
                file1: "college_id", file2: "passport_photo", file3: "signature",
              };

              const uploadedDocs = await Promise.all(
                (Object.keys(docTypeMap) as FileKey[]).map(async (key) => {
                  const file = documents[key].file!;
                  const docType = docTypeMap[key];
                  const { token, path } = upload_urls[docType];

                  const { data: uploadData, error: uploadError } = await supabase.storage
                    .from("membership-documents")
                    .uploadToSignedUrl(path, token, file, { cacheControl: "3600" });

                  if (uploadError) throw new Error(`Failed to upload ${docType}: ${uploadError.message}`);

                  const { data: { publicUrl } } = supabase.storage
                    .from("membership-documents").getPublicUrl(uploadData.path);

                  return {
                    document_type: docType, file_name: file.name, file_path: uploadData.path,
                    file_url: publicUrl, file_size: file.size, mime_type: file.type,
                  };
                })
              );

              await callEdgeFunction("upload-membership-images", {
                application_id: order.application_id, payment_id: order.payment_id, documents: uploadedDocs,
              });

              resolve();
            } catch (err) { reject(err); }
          },
        });
        rzp.open();
      });

      setReceiptNumber(order.receipt_number);
      setSubmittedEmail(data.email);
      setIsPaymentProcessing(false);
      setIsSuccess(true);

    } catch (err: unknown) {
      setIsPaymentProcessing(false);
      if (err instanceof Error && err.message === "cancelled") {
        setPaymentError(null);
      } else if (err instanceof Error && err.message.includes("upload")) {
        setPaymentError("Failed to upload documents. Please try again or contact support@navprayas.org");
      } else if (err instanceof Error && err.message.includes("signature")) {
        setPaymentError("Payment verification failed. Please contact support@navprayas.org");
      } else if (err instanceof Error && err.message.includes("Failed to load payment SDK")) {
        setPaymentError("Unable to load payment gateway. Check your internet connection and try again.");
      } else {
        const msg = err instanceof Error ? err.message : "An unexpected error occurred";
        setPaymentError(`Payment failed: ${msg}. Please try again or contact support@navprayas.org`);
      }
    }
  };

  /* ---------- derived ---------- */
  const missingFormFields = Object.entries(errors)
    .filter(([k]) => k !== "agreement")
    .map(([k]) => fieldLabels[k] ?? k);

  const missingDocs = (Object.keys(documents) as FileKey[])
    .filter((k) => !documents[k].file)
    .map((k) => fileLabels[k]);

  const showMissingPanel =
    showValidationSummary &&
    (missingFormFields.length > 0 || missingDocs.length > 0 || !agreementChecked);

  /* ============================================================ */
  /* SUCCESS SCREEN                                               */
  /* ============================================================ */
  if (isSuccess) {
    return (
      <section className="shell">
        <div className="result-screen result-success">
          <div className="result-icon-wrap success-icon-wrap">
            <svg className="result-checkmark" viewBox="0 0 52 52">
              <circle className="checkmark-circle" cx="26" cy="26" r="25" fill="none" />
              <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
            </svg>
          </div>
          <h1 className="result-title success-title">Payment Successful!</h1>
          <p className="result-sub">Your membership application has been submitted and is pending review.</p>
          {receiptNumber && (
            <div className="result-receipt-box">
              <span className="receipt-label">Reference No.</span>
              <span className="receipt-number">{receiptNumber}</span>
            </div>
          )}
          <div className="result-info-card">
            <p>A confirmation will be sent to</p>
            <strong>{submittedEmail}</strong>
            <p className="result-note">Please keep the reference number safe for future queries.</p>
          </div>
          <div className="result-steps">
            <div className="result-step done">
              <span className="step-dot">✓</span>
              <span>Payment received</span>
            </div>
            <div className="result-step done">
              <span className="step-dot">✓</span>
              <span>Application submitted</span>
            </div>
            <div className="result-step pending">
              <span className="step-dot">⏳</span>
              <span>Under review by Navprayas team</span>
            </div>
            <div className="result-step pending">
              <span className="step-dot">📧</span>
              <span>Confirmation email to be sent</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ============================================================ */
  /* PAYMENT FAILURE SCREEN                                       */
  /* ============================================================ */
  if (paymentError) {
    return (
      <section className="shell">
        <div className="result-screen result-failure">
          <div className="result-icon-wrap failure-icon-wrap">
            <div className="failure-icon">✕</div>
          </div>
          <h1 className="result-title failure-title">Payment Failed</h1>
          <p className="result-sub">{paymentError}</p>
          <div className="result-info-card failure-info">
            <p className="failure-tip-head">What to do next:</p>
            <ul className="failure-tips">
              <li>Check if any amount was deducted from your account</li>
              <li>Wait a few minutes and try again</li>
              <li>Use a different payment method if the issue persists</li>
              <li>Contact <strong>support@navprayas.org</strong> with this error</li>
            </ul>
          </div>
          <button
            className="btn btn-retry"
            onClick={() => setPaymentError(null)}
          >
            ← Try Again
          </button>
        </div>
      </section>
    );
  }

  /* ============================================================ */
  /* PAYMENT PROCESSING FULLSCREEN                               */
  /* ============================================================ */
  if (isPaymentProcessing) {
    return (
      <section className="shell">
        <div className="processing-screen">
          <div className="processing-spinner-wrap">
            <div className="processing-ring" />
            <div className="processing-ring ring-2" />
            <div className="processing-ring ring-3" />
          </div>
          <h2 className="processing-title">Processing Your Payment</h2>
          <p className="processing-sub">Please wait while we securely process your transaction.</p>
          <div className="processing-warning">
            <span className="warn-icon">⚠️</span>
            <div>
              <strong>Do NOT close, refresh, or press Back</strong>
              <p>Doing so may interrupt your payment and cause issues with your application.</p>
            </div>
          </div>
          <div className="processing-steps">
            <div className="proc-step active"><span className="proc-dot pulsing" />Creating order</div>
            <div className="proc-step active"><span className="proc-dot pulsing" />Processing payment</div>
            <div className="proc-step"><span className="proc-dot" />Uploading documents</div>
            <div className="proc-step"><span className="proc-dot" />Finalising application</div>
          </div>
        </div>
      </section>
    );
  }

  /* ============================================================ */
  /* CONFIRMATION MODAL                                           */
  /* ============================================================ */
  const cd = confirmedData;

  /* ============================================================ */
  /* MAIN FORM                                                    */
  /* ============================================================ */
  return (
    <section className="shell">

      {/* ── Confirm Modal ── */}
      {showConfirm && cd && (
        <div
          className="modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setShowConfirm(false); }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="modal-box" ref={modalRef}>
            <div className="modal-header">
              <div>
                <h2 id="modal-title" className="modal-title">Review Your Application</h2>
                <p className="modal-subtitle">Please verify all details before paying.</p>
              </div>
              <button className="modal-close" onClick={() => setShowConfirm(false)} aria-label="Close">✕</button>
            </div>

            <div className="modal-body">
              {/* Personal */}
              <div className="modal-section">
                <h3 className="modal-section-title">👤 Personal Details</h3>
                <div className="detail-grid">
                  <DetailRow label="Full Name" value={cd.fullName} />
                  <DetailRow label="Email" value={cd.email} />
                  <DetailRow label="Mother's Name" value={cd.motherName} />
                  <DetailRow label="Father's Name" value={cd.fatherName} />
                  <DetailRow label="Date of Birth" value={cd.dob} />
                  <DetailRow label="Blood Group" value={cd.blood} />
                  <DetailRow label="Gender" value={cd.gender} />
                  <DetailRow label="House No." value={cd.house} />
                  <DetailRow label="Address" value={cd.address} />
                  <DetailRow label="Candidate Phone" value={cd.candPhone} />
                  <DetailRow label="Parent Phone" value={cd.parentPhone} />
                </div>
              </div>

              {/* Academic */}
              <div className="modal-section">
                <h3 className="modal-section-title">🎓 Academic Details</h3>
                <div className="detail-grid">
                  <DetailRow label="Year of Joining" value={cd.joinYear} />
                  <DetailRow label="Entrance Exam" value={cd.examName} />
                  <DetailRow label="College" value={cd.college} />
                  <DetailRow label="Course & Branch" value={cd.course} />
                  <DetailRow label="Duration" value={cd.duration} />
                  <DetailRow label="Last Sem Result" value={cd.lastSem} />
                  <DetailRow label="12th Result" value={cd.twelfth} />
                  <DetailRow label="10th Result" value={cd.tenth} />
                  {cd.remarks && <DetailRow label="Remarks" value={cd.remarks} />}
                </div>
              </div>

              {/* Documents */}
              <div className="modal-section">
                <h3 className="modal-section-title">📎 Uploaded Documents</h3>
                <div className="doc-preview-list">
                  {fileConfig.map((fc) => {
                    const state = documents[fc.key];
                    const isImage = state.file && state.file.type.startsWith("image/");
                    const previewUrl = isImage ? URL.createObjectURL(state.file!) : null;
                    return (
                      <div className="doc-preview-item" key={fc.key}>
                        {previewUrl ? (
                          <img
                            className="doc-thumb"
                            src={previewUrl}
                            alt={fc.title}
                            onLoad={() => { if (previewUrl) URL.revokeObjectURL(previewUrl); }}
                          />
                        ) : (
                          <div className="doc-thumb doc-thumb-pdf">{fc.icon}</div>
                        )}
                        <div className="doc-info">
                          <div className="doc-name">{state.file?.name}</div>
                          <div className="doc-type">{fc.title}</div>
                          <div className="doc-size">{state.file ? (state.file.size / 1024).toFixed(1) + " KB" : ""}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <div className="modal-fee-badge">
                <span>Amount to Pay</span>
                <strong>₹ 100</strong>
              </div>
              <div className="modal-actions">
                <button className="btn btn-outline" onClick={() => setShowConfirm(false)}>
                  ← Edit Details
                </button>
                <button className="btn btn-pay" onClick={onPayNow}>
                  Pay ₹100 →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Page header ── */}
      <header className="topbar card">
        <h1>Navprayas&apos;25 Membership Form</h1>
        <p>A Platform To Learn, Grow, And Serve-Together.</p>
      </header>

      <section className="grid-2 intro">
        <div className="card hero-card">
          <h2>Join A Community Driven By Innovation, Service &amp; Social Responsibility.</h2>
          <p className="small">
            Please fill your details carefully. Keep your documents ready before you start. Your application
            will be processed after successful payment verification.
          </p>
          <div className="pill-grid">
            <div className="pill"><span>Membership Fee:</span> Rs 100</div>
            <div className="pill"><span>Validity:</span> 4 Years</div>
            <div className="pill"><span>Payment:</span> UPI/Debit/Credit</div>
            <div className="pill"><span>Uploads:</span> Max 200 KB Each</div>
          </div>
        </div>

        <div className="card rules-card">
          <h3>Eligibility</h3>
          <ol className="list">
            <li>One must be 10th pass out.</li>
            <li>One must be 12th pass out and must have attended at least one semester in college.</li>
            <li>If diploma then you have to be in 2nd year going to 3rd year of diploma course.</li>
            <li>This form is for freshers applicant only.</li>
          </ol>
          <h3 className="mt">Keep Following Documents Handy</h3>
          <ol className="list">
            <li>Passport size photo (up to 200 KB)</li>
            <li>Signature (up to 200 KB)</li>
            <li>Transaction screenshot (up to 200 KB)</li>
            <li>College ID card / fee receipt / bonafide certificate (up to 200 KB)</li>
            <li>10th result</li>
            <li>12th result or equivalent (e.g. Diploma)</li>
            <li>Last semester result</li>
          </ol>
        </div>
      </section>

      {/* ── Form ── */}
      <div className="form card">
        <div className="section-head">
          <h2>Personal Details</h2>
          <p>Use official details. Names should be without salutations (Mr/Ms).</p>
        </div>

        <div className="fields grid-2">
          <div className={`field ${errors.fullName ? "invalid" : ""}`}>
            <label htmlFor="fullName">Full Name (IN BLOCK LETTERS) <span className="req">*</span></label>
            <input id="fullName" type="text" placeholder="eg. Your Name" {...register("fullName")} />
            {errors.fullName && <p className="field-err">{errors.fullName.message}</p>}
          </div>

          <div className={`field ${errors.email ? "invalid" : ""}`}>
            <label htmlFor="email">Email Address <span className="req">*</span></label>
            <input id="email" type="email" placeholder="eg. example@gmail.com" {...register("email")} />
            {errors.email && <p className="field-err">{errors.email.message}</p>}
          </div>

          <div className={`field ${errors.motherName ? "invalid" : ""}`}>
            <label htmlFor="motherName">Mother&apos;s Name <span className="req">*</span></label>
            <input id="motherName" type="text" placeholder="Mother's Name" {...register("motherName")} />
            {errors.motherName && <p className="field-err">{errors.motherName.message}</p>}
          </div>

          <div className={`field ${errors.fatherName ? "invalid" : ""}`}>
            <label htmlFor="fatherName">Father&apos;s Name <span className="req">*</span></label>
            <input id="fatherName" type="text" placeholder="Father's Name" {...register("fatherName")} />
            {errors.fatherName && <p className="field-err">{errors.fatherName.message}</p>}
          </div>

          <div className={`field ${errors.dob ? "invalid" : ""}`}>
            <label htmlFor="dob">Date of Birth <span className="req">*</span></label>
            <div className="input-icon">
              <input id="dob" type="date" {...register("dob")} />
              <span className="icon" aria-hidden="true">📅</span>
            </div>
            {errors.dob && <p className="field-err">{errors.dob.message}</p>}
          </div>

          <div className={`field ${errors.blood ? "invalid" : ""}`}>
            <label htmlFor="blood">Blood Group <span className="req">*</span></label>
            <select id="blood" {...register("blood")}>
              <option value="">Choose</option>
              <option value="A+">A+</option><option value="A-">A-</option>
              <option value="B+">B+</option><option value="B-">B-</option>
              <option value="O+">O+</option><option value="O-">O-</option>
              <option value="AB+">AB+</option><option value="AB-">AB-</option>
            </select>
            {errors.blood && <p className="field-err">{errors.blood.message}</p>}
          </div>

          <div className={`field ${errors.house ? "invalid" : ""}`}>
            <label htmlFor="house">House No. <span className="req">*</span></label>
            <input id="house" type="text" placeholder="House/Flat No." {...register("house")} />
            {errors.house && <p className="field-err">{errors.house.message}</p>}
          </div>

          <div className={`field ${errors.gender ? "invalid" : ""}`}>
            <label htmlFor="gender">Gender <span className="req">*</span></label>
            <select id="gender" {...register("gender")}>
              <option value="">Choose</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
            {errors.gender && <p className="field-err">{errors.gender.message}</p>}
          </div>

          <div className={`field span-2 ${errors.address ? "invalid" : ""}`}>
            <label htmlFor="address">Permanent Address <span className="req">*</span></label>
            <textarea id="address" rows={3} placeholder="Street, Area, City, State, Pincode" {...register("address")} />
            {errors.address && <p className="field-err">{errors.address.message}</p>}
          </div>
        </div>

        {/* Academic */}
        <div className="sub-section">
          <div className="sub-head">
            <h2>Academic Information</h2>
            <p>Fill your college and course details. Keep it accurate to avoid rejection.</p>
          </div>
          <div className="fields grid-2">
            <div className={`field ${errors.joinYear ? "invalid" : ""}`}>
              <label htmlFor="joinYear">Year of Joining Navprayas <span className="req">*</span></label>
              <input id="joinYear" type="number" min={2000} max={2100} {...register("joinYear")} />
              {errors.joinYear && <p className="field-err">{errors.joinYear.message}</p>}
            </div>

            <div className={`field ${errors.examName ? "invalid" : ""}`}>
              <label htmlFor="examName">Name of Entrance Exam (with year) <span className="req">*</span></label>
              <input id="examName" type="text" placeholder="eg. JEE 2025/ CET 2025" {...register("examName")} />
              {errors.examName && <p className="field-err">{errors.examName.message}</p>}
            </div>

            <div className={`field ${errors.college ? "invalid" : ""}`}>
              <label htmlFor="college">College in which enrolled <span className="req">*</span></label>
              <input id="college" type="text" placeholder="College Name" {...register("college")} />
              {errors.college && <p className="field-err">{errors.college.message}</p>}
            </div>

            <div className={`field ${errors.course ? "invalid" : ""}`}>
              <label htmlFor="course">Course &amp; Branch <span className="req">*</span></label>
              <input id="course" type="text" placeholder="B.Tech CSE/ Diploma Mechanical" {...register("course")} />
              {errors.course && <p className="field-err">{errors.course.message}</p>}
            </div>

            <div className={`field ${errors.duration ? "invalid" : ""}`}>
              <label htmlFor="duration">Duration of Course <span className="req">*</span></label>
              <input id="duration" type="text" placeholder="eg. 4 Years / 3 Years" {...register("duration")} />
              {errors.duration && <p className="field-err">{errors.duration.message}</p>}
            </div>

            <div className="field">
              <label htmlFor="remarks">Any Remarks (Optional)</label>
              <input id="remarks" type="text" placeholder="Optional Note" {...register("remarks")} />
            </div>

            <p className="note span-2">
              If result is not declared, mention <b>&quot;Result not declared&quot;</b> with reason.
            </p>

            <div className={`field ${errors.lastSem ? "invalid" : ""}`}>
              <label htmlFor="lastSem">Last Semester Result <span className="req">*</span></label>
              <input id="lastSem" type="text" placeholder="Board - Year - % or CGPA - Division" {...register("lastSem")} />
              {errors.lastSem && <p className="field-err">{errors.lastSem.message}</p>}
            </div>

            <div className={`field ${errors.twelfth ? "invalid" : ""}`}>
              <label htmlFor="twelfth">12th Board / Equivalent Result <span className="req">*</span></label>
              <input id="twelfth" type="text" placeholder="Board - Year - % or CGPA - Division" {...register("twelfth")} />
              {errors.twelfth && <p className="field-err">{errors.twelfth.message}</p>}
            </div>

            <div className={`field span-2 ${errors.tenth ? "invalid" : ""}`}>
              <label htmlFor="tenth">10th Board / Equivalent Result <span className="req">*</span></label>
              <input id="tenth" type="text" placeholder="Board - Year - % or CGPA - Division" {...register("tenth")} />
              {errors.tenth && <p className="field-err">{errors.tenth.message}</p>}
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="sub-section">
          <div className="sub-head">
            <h2>Contact Information</h2>
            <p>Provide active contact numbers. WhatsApp preferred for candidate number.</p>
          </div>
          <div className="fields grid-2">
            <div className={`field ${errors.candPhone ? "invalid" : ""}`}>
              <label htmlFor="candPhone">Candidate Contact No. (WhatsApp preferred) <span className="req">*</span></label>
              <input id="candPhone" type="tel" placeholder="+91 123-456-7890" {...register("candPhone")} />
              {errors.candPhone && <p className="field-err">{errors.candPhone.message}</p>}
            </div>

            <div className={`field ${errors.parentPhone ? "invalid" : ""}`}>
              <label htmlFor="parentPhone">Parents Contact No. <span className="req">*</span></label>
              <input id="parentPhone" type="tel" placeholder="+91 123-456-7890" {...register("parentPhone")} />
              {errors.parentPhone && <p className="field-err">{errors.parentPhone.message}</p>}
            </div>
          </div>
        </div>

        {/* Documents */}
        <div className="sub-section">
          <div className="sub-head">
            <h2>Upload Documents</h2>
            <p>Upload clear images or PDFs. Each file must be within 200 KB.</p>
          </div>

          <div className="upload-wrap">
            {fileConfig.map((doc) => (
              <div className={`upload-row ${documents[doc.key].error ? "upload-row-error" : documents[doc.key].file ? "upload-row-ok" : ""}`} key={doc.key}>
                <div className="upload-left">
                  <div className="u-ico">{doc.icon}</div>
                  <div>
                    <div className="u-title">{doc.title}</div>
                    <div className="u-sub">{doc.subtitle}</div>
                    {documents[doc.key].error && (
                      <div className="u-err">{documents[doc.key].error}</div>
                    )}
                  </div>
                </div>
                <div className="upload-right">
                  <input
                    className="file"
                    type="file"
                    id={doc.key}
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(doc.key, e.target.files?.[0] ?? null)}
                  />
                  <label className={`file-btn ${documents[doc.key].error ? "file-btn-error" : documents[doc.key].file ? "file-btn-ok" : ""}`} htmlFor={doc.key}>
                    <span className="up">{documents[doc.key].file ? "✓" : "⤴"}</span>
                    <span className="fname">
                      {documents[doc.key].file?.name ?? (documents[doc.key].error ? "Upload required" : "No File Chosen")}
                    </span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          {/* Agreement */}
          <div className="agree">
            <div className="agree-top">
              <input id="agreeCheck" type="checkbox" className="agree-input" {...register("agreement")} />
              <label htmlFor="agreeCheck" className="agree-label">
                <span className="agree-box" />
                <span className="agree-title">I agree</span>
              </label>
            </div>
            <p className="agree-text">
              I declare that the information provided is true. I agree to follow the rules and values of Navprayas.
              I understand that any breach of trust or misconduct may result in disciplinary action or termination.
            </p>
            {errors.agreement && <p className="agree-error">{errors.agreement.message}</p>}
          </div>

          {/* Validation summary */}
          {showMissingPanel && (
            <div className="validation-summary">
              <div className="vs-header">
                <span className="vs-icon">⚠</span>
                <span>Please complete the following before proceeding:</span>
              </div>
              {missingFormFields.length > 0 && (
                <div className="vs-group">
                  <p className="vs-group-title">Missing / invalid fields:</p>
                  <ul className="vs-list">
                    {missingFormFields.map((f) => <li key={f}>{f}</li>)}
                  </ul>
                </div>
              )}
              {missingDocs.length > 0 && (
                <div className="vs-group">
                  <p className="vs-group-title">Missing documents:</p>
                  <ul className="vs-list">
                    {missingDocs.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
              )}
              {!agreementChecked && (
                <div className="vs-group">
                  <p className="vs-group-title">Other:</p>
                  <ul className="vs-list"><li>Agreement not accepted</li></ul>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="actions">
            <button type="button" className="btn" onClick={handleProceedClick}>
              Proceed to Payment →
            </button>
            {isValid && allDocumentsValid && agreementChecked && (
              <p className="hint hint-ready">✅ All set! Review your details and pay.</p>
            )}
          </div>
        </div>
      </div>

      <footer className="foot-space" />
    </section>
  );
}

export default MembershipForm;
