import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import {
  ArrowLeft,
  Mail,
  MessageSquare,
  MapPin,
  Phone,
  Send,
  Linkedin,
  Github,
  Twitter,
  Globe,
  Wallet,
  CheckCircle2,
  Inbox,
  Clock,
  ChevronDown,
  ChevronUp,
  User,
  ShieldCheck,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { submitTicket, getMyTickets } from "../../api/services";
import { toast } from "sonner";

interface ContactUsPageProps {
  onNavigate: (page: string) => void;
  userMode?: string;
}

export function ContactUsPage({ onNavigate, userMode = "student" }: ContactUsPageProps) {
  const isEmp = userMode === "employee";
  const [activeTab, setActiveTab] = useState<"send" | "replies">("send");
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "General Inquiry",
    message: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Tickets support system states
  const [tickets, setTickets] = useState<any[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [readTicketIds, setReadTicketIds] = useState<string[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("dark");
    localStorage.setItem("theme", "dark");
    
    // Check if token exists
    const token = localStorage.getItem("token");
    setIsLoggedIn(!!token);

    // Pre-fill user information if logged in
    const storedUser = localStorage.getItem("user");
    if (storedUser && storedUser !== "undefined") {
      try {
        const u = JSON.parse(storedUser);
        setFormData(prev => ({
          ...prev,
          name: u.name || "",
          email: u.email || ""
        }));
      } catch (e) {
        console.error(e);
      }
    }

    // Load read tickets state
    const storedRead = localStorage.getItem("readTicketIds");
    if (storedRead) {
      try {
        setReadTicketIds(JSON.parse(storedRead));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Fetch support tickets on tab change or mount
  const loadTickets = async () => {
    if (!isLoggedIn) return;
    setTicketsLoading(true);
    try {
      const res = await getMyTickets();
      setTickets(res.data || []);
    } catch (err) {
      console.error("Failed to load tickets:", err);
    } finally {
      setTicketsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "replies") {
      loadTickets();
    }
  }, [activeTab, isLoggedIn]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const currentUser = JSON.parse(localStorage.getItem("user") || "null");
    const userId = currentUser ? (currentUser._id || currentUser.id) : null;

    try {
      await submitTicket({
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
        user_id: userId
      });

      setIsSubmitting(false);
      setIsSubmitted(true);
      setFormData(prev => ({ ...prev, message: "" }));
      
      // Reload tickets
      loadTickets();
      toast.success("Support ticket submitted successfully! ✅");
    } catch (err: any) {
      console.error("Submit ticket error:", err);
      toast.error(err?.response?.data?.message || "Failed to send message ❌");
      setIsSubmitting(false);
    }
  };

  const toggleExpandTicket = (ticketId: string) => {
    if (expandedTicketId === ticketId) {
      setExpandedTicketId(null);
    } else {
      setExpandedTicketId(ticketId);
      
      // Mark resolved ticket as read
      const ticket = tickets.find(t => t.id === ticketId);
      if (ticket && ticket.status === "resolved" && !readTicketIds.includes(ticketId)) {
        const updated = [...readTicketIds, ticketId];
        setReadTicketIds(updated);
        localStorage.setItem("readTicketIds", JSON.stringify(updated));
      }
    }
  };

  const hasUnreadTickets = tickets.some(
    t => t.status === "resolved" && !readTicketIds.includes(t.id)
  );

  const contactMethods = [
    {
      icon: <Mail className={`w-6 h-6 ${isEmp ? 'text-blue-600' : 'text-[var(--accent)]'}`} />,
      title: "Email Us",
      value: "campusspend@gmail.com",
      description: "Our support team usually responds within 24 hours.",
      link: "mailto:campusspend@gmail.com"
    },
    {
      icon: <MapPin className={`w-6 h-6 ${isEmp ? 'text-cyan-600' : 'text-blue-600'}`} />,
      title: "Our Location",
      value: "Hyderabad, India",
      description: "Visit us at our student-focused development hub.",
      link: "#"
    },
    {
      icon: <Phone className={`w-6 h-6 ${isEmp ? 'text-blue-600' : 'text-green-600'}`} />,
      title: "Call Us",
      value: "+91 98765 43210",
      description: "Available Mon-Fri, 9am to 6pm IST.",
      link: "tel:+919876543210"
    }
  ];

  return (
    <div className={`min-h-screen bg-gradient-to-br ${isEmp ? 'from-blue-50 via-cyan-50 to-green-50' : 'from-purple-50 via-blue-50 to-green-50'} dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 transition-colors duration-300 pb-20 pt-safe`}>
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-800 transition-colors pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate(isLoggedIn ? "settings" : "landing")}
                className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white -ml-2"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
              <div className="h-6 w-px bg-gray-300 dark:bg-gray-700" />
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 bg-gradient-to-br ${isEmp ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-blue-500'} rounded-lg flex items-center justify-center`}>
                  <Wallet className="w-5 h-5 text-white" />
                </div>
                <span className={`text-lg font-bold bg-gradient-to-r ${isEmp ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-blue-600'} bg-clip-text text-transparent`}>
                  {isEmp ? 'CampusSpend Pro' : 'CampusSpend'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 lg:py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white mb-6">
            Get in Touch
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Have questions about CampusSpend? We're here to help you manage your money better.
            Reach out to our team anytime.
          </p>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className={`absolute -top-24 -left-24 w-96 h-96 ${isEmp ? 'bg-blue-500/10' : 'bg-purple-500/10'} rounded-full blur-3xl`}></div>
          <div className={`absolute -bottom-24 -right-24 w-96 h-96 ${isEmp ? 'bg-cyan-500/10' : 'bg-blue-500/10'} rounded-full blur-3xl`}></div>
        </div>
      </section>

      {/* Contact Content */}
      <section className="pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-5 gap-12">

            {/* Contact Info Sidebar */}
            <div className="lg:col-span-2 space-y-8">
              <div className="space-y-6">
                {contactMethods.map((method, idx) => (
                  <Card key={idx} className="p-6 border-0 shadow-md bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:shadow-lg transition-shadow">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center shrink-0">
                        {method.icon}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white mb-1">{method.title}</h3>
                        <a href={method.link} className={`${isEmp ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--accent)] dark:text-[var(--accent)]'} font-medium hover:underline block mb-1`}>
                          {method.value}
                        </a>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{method.description}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <Card className={`p-8 border-0 shadow-lg bg-gradient-to-br ${isEmp ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-blue-600'} text-white overflow-hidden relative group`}>
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-4">Connect on Social</h3>
                  <p className={`${isEmp ? 'text-blue-50' : 'text-purple-50'} mb-6 text-sm`}>Follow us for financial tips, updates, and student stories.</p>
                  <div className="flex gap-4">
                    <a href="#" className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/40 transition-colors">
                      <Linkedin className="w-5 h-5" />
                    </a>
                    <a href="#" className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/40 transition-colors">
                      <Twitter className="w-5 h-5" />
                    </a>
                    <a href="#" className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/40 transition-colors">
                      <Github className="w-5 h-5" />
                    </a>
                    <a href="#" className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/40 transition-colors">
                      <Globe className="w-5 h-5" />
                    </a>
                  </div>
                </div>
                {/* Decorative blob */}
                <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl group-hover:scale-125 transition-transform"></div>
              </Card>
            </div>

            {/* Contact Form & Replies Container */}
            <div className="lg:col-span-3 space-y-6">
              
              {/* Segmented Control Tab Bar */}
              {isLoggedIn && (
                <div className="flex bg-gray-200/50 dark:bg-gray-800/80 p-1.5 rounded-[18px] w-full max-w-sm mx-auto shadow-inner border border-gray-300/10">
                  <button
                    onClick={() => setActiveTab("send")}
                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-300 relative z-10
                      ${activeTab === "send"
                        ? `bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-md`
                        : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-300"
                      }`}
                  >
                    <MessageSquare className="w-4 h-4" />
                    Send Message
                  </button>
                  <button
                    onClick={() => setActiveTab("replies")}
                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-300 relative z-10
                      ${activeTab === "replies"
                        ? `bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-md`
                        : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-300"
                      }`}
                  >
                    <Inbox className="w-4 h-4" />
                    My Replies
                    {hasUnreadTickets && (
                      <span className="absolute top-2.5 right-2 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                      </span>
                    )}
                  </button>
                </div>
              )}

              {/* Dynamic Tab Panel */}
              <AnimatePresence mode="wait">
                {activeTab === "send" ? (
                  <motion.div
                    key="send-tab"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Card className="p-8 border-0 shadow-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-md relative overflow-hidden">
                      {isSubmitted ? (
                        <div className="py-12 text-center space-y-6 animate-in fade-in zoom-in duration-500">
                          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto text-green-600 dark:text-green-400 animate-bounce">
                            <CheckCircle2 className="w-12 h-12" />
                          </div>
                          <div>
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Message Sent!</h2>
                            <p className="text-gray-600 dark:text-gray-400">Thank you for reaching out. We've registered your ticket successfully.</p>
                          </div>
                          <Button
                            variant="outline"
                            onClick={() => setIsSubmitted(false)}
                            className="mt-4 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            Send another message
                          </Button>
                        </div>
                      ) : (
                        <>
                          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                            <MessageSquare className={`w-6 h-6 ${isEmp ? 'text-blue-600' : 'text-[var(--accent)]'}`} />
                            Send a Message
                          </h2>
                          <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid sm:grid-cols-2 gap-6">
                              <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 ml-1">Your Name</label>
                                <Input
                                  required
                                  placeholder="Rahul Kumar"
                                  className="h-12 bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700 focus:border-[var(--accent-border)]"
                                  value={formData.name}
                                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 ml-1">Email Address</label>
                                <Input
                                  required
                                  type="email"
                                  placeholder="name@email.com"
                                  className="h-12 bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700 focus:border-[var(--accent-border)]"
                                  value={formData.email}
                                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 ml-1">Subject</label>
                              <select
                                className="w-full h-12 px-3 rounded-md bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 focus:border-[var(--accent-border)] focus:ring-2 focus:ring-purple-500/20 text-sm outline-none transition-all dark:text-white"
                                value={formData.subject}
                                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                              >
                                <option value="General Inquiry">General Inquiry</option>
                                <option value="Support Request">Support Request</option>
                                <option value="Feature Suggestion">Feature Suggestion</option>
                                <option value="Bug Report">Bug Report</option>
                                <option value="Business Partnership">Business Partnership</option>
                              </select>
                            </div>

                            <div className="space-y-2">
                              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 ml-1">Message</label>
                              <Textarea
                                required
                                placeholder="How can we help you today?"
                                className="min-h-[160px] bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700 focus:border-[var(--accent-border)]"
                                value={formData.message}
                                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                              />
                            </div>

                            <Button
                              type="submit"
                              disabled={isSubmitting}
                              className={`w-full h-14 bg-gradient-to-r ${isEmp ? 'from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-blue-500/25' : 'from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-purple-500/25'} text-lg font-bold shadow-lg text-white rounded-xl`}
                            >
                              {isSubmitting ? (
                                <div className="flex items-center gap-2">
                                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                  Sending...
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <Send className="w-5 h-5" />
                                  Send Message
                                </div>
                              )}
                            </Button>
                          </form>
                        </>
                      )}
                    </Card>
                  </motion.div>
                ) : (
                  <motion.div
                    key="replies-tab"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    <Card className="p-8 border-0 shadow-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-md">
                      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                        <Inbox className={`w-6 h-6 ${isEmp ? 'text-blue-600' : 'text-[var(--accent)]'}`} />
                        My Support Tickets
                      </h2>

                      {ticketsLoading ? (
                        <div className="py-20 text-center space-y-4">
                          <div className="w-10 h-10 border-4 border-t-purple-500 border-[var(--accent-border)]/20 rounded-full animate-spin mx-auto"></div>
                          <p className="text-gray-500 dark:text-gray-400 text-sm">Fetching support tickets...</p>
                        </div>
                      ) : tickets.length === 0 ? (
                        <div className="py-16 text-center space-y-4">
                          <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto text-gray-400 dark:text-gray-500">
                            <Clock className="w-10 h-10" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">No Tickets Found</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400 max-w-sm mx-auto mt-1">
                              Submit a support request on the "Send Message" tab. When our administrators reply, your tickets will appear here.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                          {tickets.map((t: any) => {
                            const isExpanded = expandedTicketId === t.id;
                            const isResolved = t.status === "resolved";
                            const isUnread = isResolved && !readTicketIds.includes(t.id);
                            
                            return (
                              <Card 
                                key={t.id} 
                                className={`border transition-all duration-300 overflow-hidden cursor-pointer
                                  ${isExpanded 
                                    ? 'border-gray-300 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/30' 
                                    : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 bg-transparent'
                                  }`}
                                onClick={() => toggleExpandTicket(t.id)}
                              >
                                {/* Ticket Summary */}
                                <div className="p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-gray-900 dark:text-white leading-tight">
                                        {t.subject}
                                      </span>
                                      {isUnread && (
                                        <Badge className="bg-red-500 text-white animate-pulse px-2 py-0.5 text-[10px] rounded-full font-bold uppercase tracking-wider shrink-0">
                                          New Reply
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                      Submitted on {new Date(t.created_at).toLocaleDateString("en-IN", {
                                        year: "numeric",
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-3 self-end sm:self-auto">
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border shrink-0
                                      ${isResolved
                                        ? 'bg-green-500/10 text-green-600 border-green-500/20'
                                        : 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20'
                                      }`}
                                    >
                                      {t.status === "resolved" ? "Resolved" : "Pending"}
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-5 h-5 text-gray-400 shrink-0" />
                                    ) : (
                                      <ChevronDown className="w-5 h-5 text-gray-400 shrink-0" />
                                    )}
                                  </div>
                                </div>

                                {/* Ticket Details Dropdown */}
                                <AnimatePresence initial={false}>
                                  {isExpanded && (
                                    <motion.div
                                      initial={{ height: 0 }}
                                      animate={{ height: "auto" }}
                                      exit={{ height: 0 }}
                                      transition={{ duration: 0.25, ease: "easeInOut" }}
                                    >
                                      <div className="px-5 pb-5 pt-1 border-t border-gray-200 dark:border-gray-800 space-y-4 text-left">
                                        
                                        {/* User's Message */}
                                        <div className="space-y-1">
                                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Your Message</p>
                                          <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-xl text-sm text-gray-800 dark:text-gray-200">
                                            {t.message}
                                          </div>
                                        </div>

                                        {/* Admin's Response */}
                                        <div className="space-y-1">
                                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Support Response</p>
                                          {isResolved ? (
                                            <div className="p-4 bg-gradient-to-r from-emerald-500/5 to-teal-500/5 border border-emerald-500/10 rounded-xl text-sm text-gray-800 dark:text-gray-200 flex gap-3 items-start shadow-sm">
                                              <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 text-emerald-500">
                                                <ShieldCheck className="w-4 h-4" />
                                              </div>
                                              <div>
                                                <p className="font-semibold text-xs text-emerald-600 dark:text-emerald-400 mb-1">CampusSpend Admin Support</p>
                                                <p className="italic leading-relaxed">{t.admin_response}</p>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="p-4 bg-yellow-500/5 border border-yellow-500/10 rounded-xl text-sm text-gray-600 dark:text-gray-400 flex gap-3 items-start">
                                              <div className="w-8 h-8 rounded-full bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0 text-yellow-500">
                                                <AlertCircle className="w-4 h-4" />
                                              </div>
                                              <div>
                                                <p className="font-semibold text-xs text-yellow-600 dark:text-yellow-500 mb-1">Awaiting Review</p>
                                                <p className="leading-relaxed">Our support agents are currently investigating your ticket. We'll update you as soon as a resolution is reached.</p>
                                              </div>
                                            </div>
                                          )}
                                        </div>

                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </Card>
                            );
                          })}
                        </div>
                      )}
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 border-t border-gray-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex justify-center items-center gap-2 mb-4">
              <div className={`w-8 h-8 bg-gradient-to-br ${isEmp ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-blue-500'} rounded-lg flex items-center justify-center`}>
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-white">{isEmp ? 'CampusSpend Pro' : 'CampusSpend'}</span>
            </div>
            <p className="text-sm mb-6 max-w-md mx-auto">Making money management simple for students and professionals everywhere.</p>
            <div className="flex justify-center gap-8 text-sm">
              <button onClick={() => onNavigate(isLoggedIn ? "dashboard" : "landing")} className="hover:text-white transition-colors text-sm font-normal">Home</button>
              <button onClick={() => onNavigate('privacy-policy')} className="hover:text-white transition-colors text-sm font-normal">Privacy</button>
              <button onClick={() => onNavigate('help-center')} className="hover:text-white transition-colors text-sm font-normal">Help Center</button>
            </div>
            <div className="mt-8 pt-8 border-t border-gray-800">
              <p>&copy; 2026 CampusSpend. Made By Himakar. All Rights Reserved.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {}
function Badge({ className, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center text-xs font-semibold ${className}`}
      {...props}
    />
  );
}
