import { state } from './state.js?v=15';
import { esc } from './escape.js?v=15';

const dict = {
  // Brand & Shell
  'app.name': { ar: 'برايم ERP', en: 'Prime ERP' },
  'app.subtitle': { ar: 'الموارد البشرية والرواتب', en: 'HR & Payroll System' },
  'app.compliance_badge': { ar: 'متوافق مع التأمينات ومدد وقوى', en: 'GOSI · WPS · Qiwa Ready' },
  'nav.group.main': { ar: 'الرئيسية', en: 'Overview' },
  'nav.group.hr': { ar: 'شؤون الموظفين', en: 'Human Resources' },
  'nav.group.payroll': { ar: 'الرواتب والمالية', en: 'Payroll & Finance' },
  'nav.group.system': { ar: 'النظام', en: 'System' },
  'nav.dashboard': { ar: 'لوحة التحكم', en: 'Dashboard' },
  'nav.employees': { ar: 'الموظفون والعقود', en: 'Employees & Contracts' },
  'nav.documents': { ar: 'الوثائق والتنبيهات', en: 'Documents & Alerts' },
  'nav.attendance': { ar: 'الحضور والعمل الإضافي', en: 'Attendance & Overtime' },
  'nav.leaves': { ar: 'الإجازات', en: 'Leave Requests' },
  'nav.loans': { ar: 'السلف والقروض', en: 'Loans & Advances' },
  'nav.payroll': { ar: 'الرواتب وحماية الأجور', en: 'Payroll & WPS' },
  'nav.settings': { ar: 'الإعدادات والصلاحيات', en: 'Settings & RBAC' },
  'nav.logout': { ar: 'تسجيل الخروج', en: 'Sign out' },
  'theme.dark': { ar: 'الوضع الداكن', en: 'Dark mode' },
  'theme.light': { ar: 'الوضع الفاتح', en: 'Light mode' },
  'bio.label': { ar: 'بصمة BioTime', en: 'BioTime 8.5' },
  'bio.live': { ar: 'مباشر', en: 'Live' },
  'bio.sync_short': { ar: 'مزامنة البصمة', en: 'Sync BioTime' },

  // Roles
  'role.label': { ar: 'معاينة الصلاحية', en: 'Preview Role' },
  'role.admin': { ar: 'مدير النظام', en: 'Admin' },
  'role.hr_manager': { ar: 'مدير الموارد البشرية', en: 'HR Manager' },
  'role.accountant': { ar: 'محاسب الرواتب', en: 'Accountant' },
  'role.staff': { ar: 'موظف (قراءة فقط)', en: 'Staff (Read-only)' },

  // Common
  'common.search': { ar: 'بحث...', en: 'Search...' },
  'common.all': { ar: 'الكل', en: 'All' },
  'common.active': { ar: 'نشط', en: 'Active' },
  'common.inactive': { ar: 'غير نشط', en: 'Inactive' },
  'common.terminated': { ar: 'منتهي الخدمة', en: 'Terminated' },
  'common.pending': { ar: 'قيد الانتظار', en: 'Pending' },
  'common.approved': { ar: 'معتمد', en: 'Approved' },
  'common.rejected': { ar: 'مرفوض', en: 'Rejected' },
  'common.draft': { ar: 'مسودة', en: 'Draft' },
  'common.paid': { ar: 'مدفوع', en: 'Paid' },
  'common.completed': { ar: 'مكتمل', en: 'Completed' },
  'common.save': { ar: 'حفظ', en: 'Save' },
  'common.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'common.close': { ar: 'إغلاق', en: 'Close' },
  'common.view': { ar: 'عرض', en: 'View' },
  'common.edit': { ar: 'تعديل', en: 'Edit' },
  'common.export': { ar: 'تصدير', en: 'Export' },
  'common.sar': { ar: 'ر.س', en: 'SAR' },
  'common.days': { ar: 'يوم', en: 'days' },
  'common.hours': { ar: 'ساعة', en: 'hrs' },
  'common.minutes': { ar: 'دقيقة', en: 'min' },
  'common.no_permission': { ar: 'لا تملك صلاحية الوصول إلى هذه الوحدة في الدور الحالي.', en: 'Your current role does not have permission to view this module.' },
  'common.empty': { ar: 'لا توجد بيانات مطابقة.', en: 'No matching records found.' },
  'common.saudi': { ar: 'سعودي', en: 'Saudi' },
  'common.non_saudi': { ar: 'غير سعودي', en: 'Non-Saudi' },

  // Login & Security
  'login.title': { ar: 'تسجيل الدخول إلى برايم ERP', en: 'Sign in to Prime ERP' },
  'login.desc': { ar: 'منصة إدارة الموارد البشرية والرواتب المتوافقة مع أنظمة العمل السعودية.', en: 'Saudi HR & Payroll operations with GOSI, WPS, and Qiwa compliance.' },
  'login.username': { ar: 'اسم المستخدم', en: 'Username' },
  'login.password': { ar: 'كلمة المرور', en: 'Password' },
  'login.confirm_password': { ar: 'تأكيد كلمة المرور', en: 'Confirm Password' },
  'login.submit': { ar: 'دخول', en: 'Sign in' },
  'login.setup_title': { ar: 'إعداد حساب مدير النظام الأول', en: 'Initial Admin Setup' },
  'login.setup_desc': { ar: 'قم بإنشاء حساب مدير النظام الأول لحماية بيانات الموارد البشرية والرواتب (مرة واحدة فقط).', en: 'Create the first Admin account to protect HR & payroll data (one-time setup).' },
  'login.setup_submit': { ar: 'إنشاء حساب المدير والدخول', en: 'Create Admin & Sign In' },
  'login.pw_mismatch': { ar: 'كلمتا المرور غير متطابقتين', en: 'Passwords do not match' },
  'login.pw_short': { ar: 'يجب أن تتكون كلمة المرور من 4 أحرف على الأقل', en: 'Password must be at least 4 characters' },
  'auth.change_pw': { ar: 'تغيير كلمة المرور', en: 'Change Password' },
  'auth.current_pw': { ar: 'كلمة المرور الحالية', en: 'Current Password' },
  'auth.new_pw': { ar: 'كلمة المرور الجديدة (4 أحرف فأكثر)', en: 'New Password (min 4 chars)' },
  'auth.pw_changed': { ar: 'تم تحديث كلمة المرور بنجاح', en: 'Password updated successfully' },
  'user.section': { ar: 'حسابات المستخدمين', en: 'User Accounts' },
  'user.add': { ar: 'إضافة مستخدم', en: 'Add User' },
  'user.role': { ar: 'الدور والصلاحية', en: 'Role' },
  'user.last_login': { ar: 'آخر دخول', en: 'Last Login' },
  'user.reset_pw': { ar: 'إعادة تعيين كلمة المرور', en: 'Reset Password' },
  'user.disable': { ar: 'تعطيل', en: 'Disable' },
  'user.enable': { ar: 'تفعيل', en: 'Enable' },
  'user.created': { ar: 'تم إنشاء حساب المستخدم بنجاح', en: 'User account created' },
  'user.updated': { ar: 'تم تحديث حساب المستخدم', en: 'User account updated' },
  'rbac.add_role': { ar: 'إضافة دور جديد', en: 'Add Role' },
  'rbac.edit_role': { ar: 'تعديل صلاحيات الدور', en: 'Edit Role Permissions' },
  'rbac.role_key': { ar: 'معرف الدور (إنجليزي صغير)', en: 'Role Key (lowercase)' },
  'rbac.saved': { ar: 'تم حفظ صلاحيات الدور بنجاح', en: 'Role permissions saved' },
  'rbac.deleted': { ar: 'تم حذف الدور بنجاح', en: 'Custom role deleted' },

  // Dashboard
  'dash.total_employees': { ar: 'إجمالي الموظفين النشطين', en: 'Active Employees' },
  'dash.saudization': { ar: 'نسبة التوطين (نطاقات)', en: 'Saudization (Nitaqat)' },
  'dash.expiring_docs': { ar: 'وثائق تنتهي خلال 60 يوماً', en: 'Docs Expiring (60d)' },
  'dash.monthly_payroll': { ar: 'صافي رواتب الشهر الحالي', en: 'Current Month Net Payroll' },
  'dash.nitaqat_title': { ar: 'توزيع التوطين (نطاقات)', en: 'Saudization Breakdown (Nitaqat)' },
  'dash.nitaqat_band': { ar: 'النطاق البلاتيني', en: 'Platinum Band' },
  'dash.alerts_title': { ar: 'تنبيهات انتهاء الوثائق', en: 'Document Expiry Alerts' },
  'dash.pending_leaves': { ar: 'طلبات الإجازة المعلقة', en: 'Pending Leave Approvals' },
  'dash.payroll_status': { ar: 'حالة مسير الرواتب', en: 'Payroll Run Status' },
  'dash.view_all': { ar: 'عرض الكل', en: 'View all' },
  'dash.checked_in': { ar: 'الحاضرون اليوم', en: 'Checked In Today' },
  'dash.trend_title': { ar: 'مؤشر الحضور لآخر 7 أيام', en: '7-Day Attendance Volume' },
  'dash.trend_sub': { ar: 'الحضور اليومي (يسار) مقابل التأخير (يمين)', en: 'Daily check-ins (left) vs. late arrivals (right)' },
  'dash.coverage_title': { ar: 'تغطية الورديات ونطاقات', en: 'Shift Coverage & Nitaqat' },
  'dash.target_marker': { ar: 'الهدف |', en: 'Target |' },

  // Employees
  'emp.add': { ar: 'إضافة موظف', en: 'Add Employee' },
  'emp.code': { ar: 'الرقم الوظيفي', en: 'Emp Code' },
  'emp.name': { ar: 'الاسم', en: 'Employee' },
  'emp.id_number': { ar: 'الهوية / الإقامة', en: 'National ID / Iqama' },
  'emp.nationality': { ar: 'الجنسية', en: 'Nationality' },
  'emp.department': { ar: 'القسم', en: 'Department' },
  'emp.job_title': { ar: 'المسمى الوظيفي', en: 'Job Title' },
  'emp.salary': { ar: 'إجمالي الراتب', en: 'Gross Salary' },
  'emp.status': { ar: 'الحالة', en: 'Status' },
  'emp.iban': { ar: 'رقم الآيبان (IBAN)', en: 'Saudi IBAN' },
  'emp.hire_date': { ar: 'تاريخ التعيين', en: 'Hire Date' },
  'emp.contract': { ar: 'تفاصيل العقد والتأمينات', en: 'Contract & GOSI Details' },
  'emp.contract_type': { ar: 'نوع العقد', en: 'Contract Type' },
  'emp.fixed': { ar: 'محدد المدة', en: 'Fixed-term' },
  'emp.unlimited': { ar: 'غير محدد المدة', en: 'Unlimited' },
  'emp.qiwa_no': { ar: 'رقم عقد قوى', en: 'Qiwa Contract No.' },
  'emp.basic': { ar: 'الراتب الأساسي', en: 'Basic Salary' },
  'emp.housing': { ar: 'بدل السكن', en: 'Housing Allowance' },
  'emp.transport': { ar: 'بدل النقل', en: 'Transport Allowance' },
  'emp.other': { ar: 'بدلات أخرى', en: 'Other Allowances' },
  'emp.gosi_emp': { ar: 'استقطاع التأمينات (الموظف)', en: 'GOSI Employee Share' },
  'emp.gosi_org': { ar: 'مساهمة التأمينات (الشركة)', en: 'GOSI Employer Share' },
  'emp.id_err': { ar: 'يجب أن يتكون رقم الهوية/الإقامة من 10 أرقام ويبدأ بـ 1 أو 2', en: 'ID/Iqama must be 10 digits starting with 1 or 2' },
  'emp.iban_err': { ar: 'يجب أن يبدأ الآيبان بـ SA متبوعاً بـ 22 خانة', en: 'IBAN must start with SA followed by 22 characters' },
  'emp.created': { ar: 'تمت إضافة الموظف والعقد بنجاح', en: 'Employee and contract created' },
  'emp.edit': { ar: 'تعديل بيانات الموظف', en: 'Edit Employee' },
  'emp.updated': { ar: 'تم تحديث بيانات الموظف بنجاح', en: 'Employee updated successfully' },

  // Documents
  'doc.add': { ar: 'إضافة وثيقة', en: 'Add Document' },
  'doc.type': { ar: 'نوع الوثيقة', en: 'Document Type' },
  'doc.number': { ar: 'رقم الوثيقة', en: 'Document No.' },
  'doc.issue': { ar: 'تاريخ الإصدار', en: 'Issue Date' },
  'doc.expiry': { ar: 'تاريخ الانتهاء', en: 'Expiry Date' },
  'doc.remaining': { ar: 'المدة المتبقية', en: 'Remaining' },
  'doc.iqama': { ar: 'إقامة', en: 'Iqama' },
  'doc.national_id': { ar: 'هوية وطنية', en: 'National ID' },
  'doc.passport': { ar: 'جواز سفر', en: 'Passport' },
  'doc.medical_insurance': { ar: 'تأمين طبي', en: 'Medical Insurance' },
  'doc.work_permit': { ar: 'رخصة عمل', en: 'Work Permit' },
  'doc.expired': { ar: 'منتهية', en: 'Expired' },
  'doc.expiring_soon': { ar: 'تنتهي قريباً', en: 'Expiring Soon' },
  'doc.valid': { ar: 'سارية', en: 'Valid' },
  'doc.r2_file': { ar: 'ملف PDF (R2)', en: 'PDF File (R2)' },
  'doc.added': { ar: 'تمت إضافة الوثيقة بنجاح', en: 'Document added' },

  // Attendance
  'att.add': { ar: 'تسجيل حضور', en: 'Log Attendance' },
  'att.date': { ar: 'التاريخ', en: 'Work Date' },
  'att.checkin': { ar: 'الحضور', en: 'Check-in' },
  'att.checkout': { ar: 'الانصراف', en: 'Check-out' },
  'att.late': { ar: 'تأخير (دقيقة)', en: 'Late (min)' },
  'att.overtime': { ar: 'إضافي (دقيقة)', en: 'Overtime (min)' },
  'att.ot_pay': { ar: 'قيمة الإضافي', en: 'OT Value' },
  'att.present': { ar: 'حاضر', en: 'Present' },
  'att.absent': { ar: 'غائب', en: 'Absent' },
  'att.late_status': { ar: 'متأخر', en: 'Late' },
  'att.on_leave': { ar: 'في إجازة', en: 'On Leave' },
  'att.today': { ar: 'اليوم', en: 'Today' },
  'att.yesterday': { ar: 'أمس', en: 'Yesterday' },
  'att.unlinked_section': { ar: 'بصمات BioTime غير مرتبطة بموظف في هذا اليوم', en: 'Unlinked BioTime punches on this date' },
  'att.link_emp': { ar: 'ربط بموظف', en: 'Link Employee' },
  'att.connect_biotime': { ar: 'ربط بالبصمة', en: 'Connect BioTime' },
  'att.select_badge': { ar: 'اختر من بصمات BioTime غير المرتبطة', en: 'Choose an unlinked BioTime badge' },
  'att.or_enter_badge': { ar: 'أو أدخل رقم البصمة يدوياً', en: 'Or enter badge code manually' },
  'att.linked_toast': { ar: 'تم ربط رقم البصمة بالموظف وإعادة حساب الحضور', en: 'BioTime badge linked and attendance recalculated' },
  'att.formula_note': { ar: 'معادلة العمل الإضافي: (دقائق الإضافي ÷ 60) × (الراتب الأساسي ÷ 240) × 1.5', en: 'Overtime formula: (OT min ÷ 60) × (Basic ÷ 240) × 1.5' },
  'att.logged': { ar: 'تم تسجيل الحضور بنجاح', en: 'Attendance logged' },
  'att.biotime_live': { ar: 'مزامنة BioTime التلقائية (كل دقيقتين)', en: 'BioTime Auto-Sync (every 2 min)' },
  'att.sync_now': { ar: 'مزامنة BioTime الآن', en: 'Sync BioTime Now' },
  'att.syncing': { ar: 'جاري المزامنة...', en: 'Syncing...' },
  'att.synced_toast': { ar: 'تمت مزامنة بصمات BioTime بنجاح', en: 'BioTime punches synced' },
  'att.last_sync': { ar: 'آخر مزامنة', en: 'Last sync' },
  'att.punches': { ar: 'بصمة', en: 'punches' },
  'att.terminal': { ar: 'الجهاز / المصدر', en: 'Terminal / Source' },
  'att.manual': { ar: 'يدوي', en: 'Manual' },
  'att.unlinked': { ar: 'غير مرتبط', en: 'Unlinked badge' },
  'att.biotime_code': { ar: 'رقم البصمة (BioTime)', en: 'BioTime Badge Code' },
  'att.search_badge': { ar: 'ابحث بالاسم أو رقم البصمة...', en: 'Search BioTime name or badge #...' },
  'att.search_emp': { ar: 'ابحث باسم الموظف أو رقمه...', en: 'Search employee name or code...' },
  'att.estimated_matches': { ar: 'أقرب التقديرات حسب الاسم', en: 'Estimated Matches by Name' },
  'att.all_unlinked_badges': { ar: 'البصمات غير المرتبطة', en: 'Unlinked Badges' },
  'att.match_pct': { ar: 'تطابق', en: 'match' },
  'att.change_bio': { ar: 'تغيير البصمة', en: 'Change Bio' },
  'att.unlink_bio': { ar: 'إلغاء ربط البصمة', en: 'Unlink Badge' },
  'att.unlinked_toast': { ar: 'تم إلغاء ربط البصمة بالموظف', en: 'BioTime badge unlinked' },
  'att.add_reason': { ar: '+ سبب', en: '+ Reason' },
  'att.edit_reason': { ar: 'تعديل السبب', en: 'Edit Reason' },
  'att.reason_title': { ar: 'سبب الغياب أو الانصراف المبكر', en: 'Absence / Early Exit Reason' },
  'att.note_type': { ar: 'التصنيف', en: 'Category' },
  'att.note_excused_absence': { ar: 'غياب بعذر / إذن', en: 'Excused Absence' },
  'att.note_unexcused_absence': { ar: 'غياب بدون عذر', en: 'Unexcused Absence' },
  'att.note_early_exit': { ar: 'انصراف مبكر بعذر', en: 'Early Exit (Excused)' },
  'att.note_sick': { ar: 'إجازة / عذر مرضي', en: 'Sick / Medical' },
  'att.note_other': { ar: 'ملاحظة أخرى', en: 'Other Note' },
  'att.reason_placeholder': { ar: 'اكتب السبب (اتركه فارغاً للحذف)...', en: 'Enter reason (leave blank to clear)...' },
  'att.note_saved': { ar: 'تم حفظ السبب بنجاح', en: 'Attendance reason saved' },
  'att.work_hours': { ar: 'ساعات العمل', en: 'Work Hours' },
  'att.completed_work': { ar: 'أكمل الدوام', en: 'Completed' },
  'att.left_early': { ar: 'غادر مبكراً', en: 'Left Early' },

  // Leaves
  'leave.add': { ar: 'طلب إجازة', en: 'Request Leave' },
  'leave.type': { ar: 'نوع الإجازة', en: 'Leave Type' },
  'leave.annual': { ar: 'سنوية', en: 'Annual' },
  'leave.sick': { ar: 'مرضية', en: 'Sick' },
  'leave.unpaid': { ar: 'بدون راتب', en: 'Unpaid' },
  'leave.emergency': { ar: 'طارئة', en: 'Emergency' },
  'leave.period': { ar: 'الفترة', en: 'Period' },
  'leave.days': { ar: 'الأيام', en: 'Days' },
  'leave.reason': { ar: 'السبب', en: 'Reason' },
  'leave.approve': { ar: 'اعتماد', en: 'Approve' },
  'leave.reject': { ar: 'رفض', en: 'Reject' },
  'leave.approved_msg': { ar: 'تم اعتماد طلب الإجازة', en: 'Leave request approved' },
  'leave.rejected_msg': { ar: 'تم رفض طلب الإجازة', en: 'Leave request rejected' },
  'leave.created_msg': { ar: 'تم إنشاء طلب الإجازة', en: 'Leave request submitted' },

  // Loans
  'loan.add': { ar: 'سلفة جديدة', en: 'New Loan' },
  'loan.total': { ar: 'إجمالي السلفة', en: 'Total Amount' },
  'loan.monthly': { ar: 'القسط الشهري', en: 'Monthly Deduction' },
  'loan.remaining': { ar: 'الرصيد المتبقي', en: 'Remaining Balance' },
  'loan.start_month': { ar: 'شهر البداية', en: 'Start Month' },
  'loan.progress': { ar: 'السداد', en: 'Repayment' },
  'loan.created': { ar: 'تم تسجيل السلفة بنجاح', en: 'Loan created' },
  'loan.active_count': { ar: 'السلف النشطة', en: 'Active Advances' },
  'loan.outstanding': { ar: 'الرصيد المتبقي', en: 'Outstanding Balance' },
  'loan.monthly_recovery': { ar: 'الاستقطاع الشهري', en: 'Monthly Recovery' },
  'loan.completed_count': { ar: 'السلف المكتملة', en: 'Completed Loans' },

  // Payroll & WPS
  'pay.month': { ar: 'شهر المسير', en: 'Payroll Period' },
  'pay.gross': { ar: 'إجمالي المستحقات', en: 'Total Gross' },
  'pay.deductions': { ar: 'إجمالي الاستقطاعات', en: 'Total Deductions' },
  'pay.net': { ar: 'صافي الرواتب', en: 'Total Net Pay' },
  'pay.gosi_employer': { ar: 'مساهمة الشركة (التأمينات)', en: 'Employer GOSI' },
  'pay.approve_run': { ar: 'اعتماد المسير', en: 'Approve Payroll' },
  'pay.mark_paid': { ar: 'تأكيد الصرف', en: 'Mark as Paid' },
  'pay.wps_preview': { ar: 'معاينة ملف حماية الأجور (WPS)', en: 'Preview WPS CSV' },
  'pay.wps_download': { ar: 'تنزيل ملف WPS (UTF-8 BOM)', en: 'Download WPS CSV' },
  'pay.bank': { ar: 'البنك', en: 'Bank Format' },
  'pay.approved_toast': { ar: 'تم اعتماد مسير الرواتب بنجاح', en: 'Payroll run approved' },
  'pay.paid_toast': { ar: 'تم تأكيد صرف الرواتب وتحديث أرصدة السلف', en: 'Payroll marked as paid' },
  'pay.stage_draft': { ar: '1. مسودة ومراجعة', en: '1. Draft & Review' },
  'pay.stage_approved': { ar: '2. معتمد للصرف', en: '2. Approved' },
  'pay.stage_paid': { ar: '3. تم الصرف', en: '3. Paid' },

  // Settings
  'set.departments': { ar: 'الأقسام', en: 'Departments' },
  'set.shifts': { ar: 'قوالب الورديات (Shift Presets)', en: 'Shift Presets' },
  'set.rbac': { ar: 'مصفوفة الصلاحيات (RBAC)', en: 'RBAC Permission Matrix' },
  'set.audit': { ar: 'سجل التدقيق (غير قابل للتعديل)', en: 'Immutable Audit Logs' },
  'set.module': { ar: 'الوحدة', en: 'Module' },
  'set.can_view': { ar: 'عرض', en: 'View' },
  'set.can_create': { ar: 'إنشاء', en: 'Create' },
  'set.can_edit': { ar: 'تعديل', en: 'Edit' },
  'set.can_approve': { ar: 'اعتماد', en: 'Approve' },
  'set.can_export': { ar: 'تصدير', en: 'Export' },
  'bio.emp_section': { ar: 'موظفو جهاز البصمة (BioTime 192.168.1.41:8081)', en: 'BioTime Device Employees (192.168.1.41:8081)' },
  'bio.emp_load': { ar: 'جلب / تحديث من BioTime', en: 'Load / Refresh BioTime' },
  'bio.emp_add': { ar: 'إضافة إلى BioTime', en: 'Add to BioTime' },
  'bio.emp_edit': { ar: 'تعديل في BioTime', en: 'Edit in BioTime' },
  'bio.emp_code': { ar: 'رقم البصمة (Badge)', en: 'BioTime Code' },
  'bio.first_name': { ar: 'الاسم الأول (إنجليزي/عربي)', en: 'First Name' },
  'bio.last_name': { ar: 'اسم العائلة', en: 'Last Name' },
  'bio.areas': { ar: 'المناطق / الأجهزة', en: 'Areas / Terminals' },
  'bio.fp': { ar: 'البصمة', en: 'Biometrics' },
  'bio.created': { ar: 'تمت إضافة الموظف إلى BioTime', en: 'Employee added to BioTime' },
  'bio.updated': { ar: 'تم تحديث بيانات الموظف في BioTime', en: 'BioTime employee updated' },
  'bio.deleted': { ar: 'تم حذف الموظف من BioTime', en: 'Employee removed from BioTime' },
  'bio.confirm_del': { ar: 'حذف هذا الموظف من جهاز BioTime نهائياً؟', en: 'Remove this employee from BioTime?' },

  // Shifts
  'shift.label': { ar: 'الوردية', en: 'Shift' },
  'shift.add': { ar: 'إضافة قالب وردية', en: 'Add Shift Preset' },
  'shift.name_ar': { ar: 'اسم الوردية (عربي)', en: 'Shift Name (Arabic)' },
  'shift.name_en': { ar: 'اسم الوردية (إنجليزي)', en: 'Shift Name (English)' },
  'shift.start': { ar: 'وقت البداية', en: 'Start Time' },
  'shift.end': { ar: 'وقت النهاية', en: 'End Time' },
  'shift.duration': { ar: 'ساعات العمل', en: 'Duration' },
  'shift.grace': { ar: 'فترة السماح (دقيقة)', en: 'Grace Period (min)' },
  'shift.assigned_count': { ar: 'الموظفون المعينون', en: 'Assigned Staff' },
  'shift.overnight': { ar: 'ليلي (عبر منتصف الليل)', en: 'Overnight' },
  'shift.assign_title': { ar: 'تعيين الوردية', en: 'Assigned Shift' },
  'shift.save_assignment': { ar: 'حفظ الوردية', en: 'Save Shift' },
  'shift.created': { ar: 'تم إنشاء قالب الوردية بنجاح', en: 'Shift preset created' },
  'shift.edit': { ar: 'تعديل قالب الوردية', en: 'Edit Shift Preset' },
  'shift.saved': { ar: 'تم تحديث قالب الوردية بنجاح', en: 'Shift preset updated' },
  'shift.delete': { ar: 'حذف', en: 'Delete' },
  'shift.deleted': { ar: 'تم حذف قالب الوردية', en: 'Shift preset deleted' },
  'shift.delete_in_use': { ar: 'لا يمكن حذف وردية معيّن عليها موظفون', en: 'Cannot delete a shift with assigned staff' },
  'shift.updated': { ar: 'تم تحديث وردية الموظف بنجاح', en: 'Employee shift updated' },
  'shift.mobile': { ar: 'رقم الجوال', en: 'Mobile' },
  'shift.iqama_prof': { ar: 'المهنة في الإقامة', en: 'Iqama Profession' },
  'shift.unassigned': { ar: 'غير محدد', en: 'Unassigned' },
};

export function t(key) {
  const entry = dict[key];
  if (!entry) return key;
  return entry[state.lang] || entry.ar || key;
}

export function bi(arText, enText) {
  const raw = state.lang === 'en' ? enText || arText || '' : arText || enText || '';
  return esc(raw);
}

export function formatSAR(amount) {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return `<span class="ltr-num">${formatted}</span> <span class="text-xs text-ink-muted">${t('common.sar')}</span>`;
}

export function formatNumber(num) {
  return `<span class="ltr-num">${Number(num || 0).toLocaleString('en-US')}</span>`;
}

export function formatTime12(hm) {
  const s = String(hm || '').trim();
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return s || '—';
  let h = Number(m[1]);
  const min = m[2];
  const isPm = h >= 12;
  h = h % 12 || 12;
  const hh = String(h).padStart(2, '0');
  const suffix = state.lang === 'en' ? (isPm ? 'PM' : 'AM') : (isPm ? 'م' : 'ص');
  return `${hh}:${min} ${suffix}`;
}

export function formatTime12Html(hm) {
  const s = String(hm || '').trim();
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return `<span class="ltr-num text-ink-muted">${esc(s || '—')}</span>`;
  let h = Number(m[1]);
  const min = m[2];
  const isPm = h >= 12;
  h = h % 12 || 12;
  const hh = String(h).padStart(2, '0');
  const suffix = state.lang === 'en' ? (isPm ? 'PM' : 'AM') : (isPm ? 'م' : 'ص');
  const dir = state.lang === 'en' ? 'ltr' : 'rtl';
  return `<span class="inline-flex items-baseline gap-1 whitespace-nowrap" dir="${dir}"><span class="ltr-num">${hh}:${min}</span><span class="text-[11px] opacity-85">${suffix}</span></span>`;
}

export function formatTimeRange12(startHm, endHm) {
  const dir = state.lang === 'en' ? 'ltr' : 'rtl';
  return `<span class="inline-flex items-center gap-2 whitespace-nowrap" dir="${dir}">${formatTime12Html(startHm)}<span class="text-ink-muted">–</span>${formatTime12Html(endHm)}</span>`;
}
