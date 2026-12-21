"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Search,
  Plus,
  Mail,
  User,
  Shield,
  Trash2,
  Lock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  Eye,
  EyeOff,
  ChevronRight,
  Check,
  Pencil
} from "lucide-react";
import { getAllPlatformUsers, updateUserStatus, deleteUser, createPlatformAdmin, updatePlatformAdmin } from "@/app/actions/superadmin";
import { toast } from "sonner";

const AVAILABLE_PAGES = [
  { id: "/superadmin/dashboard", name: "Tableau de bord" },
  { id: "/superadmin/companies", name: "Entreprises" },
  { id: "/superadmin/subscriptions", name: "Abonnements" },
  { id: "/superadmin/payments", name: "Paiements" },
  { id: "/superadmin/invoices", name: "Facturation" },
  { id: "/superadmin/users", name: "Utilisateurs" },
  { id: "/superadmin/stations", name: "Toutes les stations" },
  { id: "/superadmin/notifications", name: "Notifications" },
  { id: "/superadmin/support", name: "Support client" },
  { id: "/superadmin/reports", name: "Rapports" },
  { id: "/superadmin/admins", name: "Administrateurs" },
  { id: "/superadmin/backups", name: "Sauvegardes" },
  { id: "/superadmin/security", name: "Sécurité" },
  { id: "/superadmin/settings", name: "Paramètres" },
];

export default function AdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  // State pour le modal d'ajout/modification
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "ADMIN" as "ADMIN" | "SUPERADMIN",
    permissions: [] as string[]
  });

  useEffect(() => {
    loadAdmins();
  }, []);

  async function loadAdmins() {
    try {
      setLoading(true);
      const allUsers = await getAllPlatformUsers();
      // On affiche les ADMIN et SUPERADMIN
      const platformAdmins = allUsers.filter((u: any) => u.role === "ADMIN" || u.role === "SUPERADMIN");
      setAdmins(platformAdmins);
    } catch (error) {
      toast.error("Erreur lors du chargement des administrateurs");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleStatus(adminId: string, currentStatus: string) {
    const action = currentStatus === 'ACTIVE' ? 'désactiver' : 'réactiver';
    if (!confirm(`Voulez-vous vraiment ${action} cet administrateur ?`)) return;

    setProcessingId(adminId);
    try {
      const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await updateUserStatus(adminId, newStatus);
      toast.success(`Administrateur ${newStatus === 'ACTIVE' ? 'réactivé' : 'désactivé'}`);
      await loadAdmins();
    } catch (error: any) {
      toast.error(error.message || "Erreur de mise à jour");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleDelete(adminId: string, name: string) {
    if (!confirm(`ATTENTION : Voulez-vous vraiment supprimer définitivement ${name} ?\nCette action est irréversible.`)) return;

    setProcessingId(adminId);
    try {
      await deleteUser(adminId);
      toast.success("Administrateur supprimé avec succès");
      await loadAdmins();
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la suppression");
    } finally {
      setProcessingId(null);
    }
  }

  const handleTogglePermission = (pageId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(pageId)
        ? prev.permissions.filter(p => p !== pageId)
        : [...prev.permissions, pageId]
    }));
  };

  const handleEdit = (admin: any) => {
    setEditingAdminId(admin.id);
    setFormData({
      name: admin.name || "",
      email: admin.email || "",
      password: "", // On ne pré-remplit pas le mot de passe pour la sécurité
      role: admin.role,
      permissions: admin.permissions ? JSON.parse(admin.permissions) : []
    });
    setShowAddModal(true);
  };

  const handleOpenAdd = () => {
    setEditingAdminId(null);
    setFormData({
      name: "",
      email: "",
      password: "",
      role: "ADMIN",
      permissions: []
    });
    setShowAddModal(true);
  };

  const handleSelectAllPermissions = () => {
    if (formData.permissions.length === AVAILABLE_PAGES.length) {
      setFormData(prev => ({ ...prev, permissions: [] }));
    } else {
      setFormData(prev => ({ ...prev, permissions: AVAILABLE_PAGES.map(p => p.id) }));
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    // Le mot de passe est obligatoire uniquement à la création
    if (!editingAdminId && !formData.password) {
      toast.error("Le mot de passe est obligatoire pour un nouveau compte");
      return;
    }

    if (formData.permissions.length === 0) {
      toast.error("Veuillez sélectionner au moins une page accessible");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingAdminId) {
        await updatePlatformAdmin(editingAdminId, formData);
        toast.success("Administrateur mis à jour avec succès");
      } else {
        await createPlatformAdmin(formData);
        toast.success("Administrateur créé avec succès");
      }
      setShowAddModal(false);
      setEditingAdminId(null);
      setFormData({
        name: "",
        email: "",
        password: "",
        role: "ADMIN",
        permissions: []
      });
      await loadAdmins();
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de l'opération");
    } finally {
      setIsSubmitting(false);
    }
  }

  const filteredAdmins = admins.filter(a =>
    (a.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.email || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">ADMINISTRATEURS SYSTÈME</h1>
          <p className="text-neutral-500 font-medium mt-1">Gérez les accès et privilèges des administrateurs ASIKA-PRO</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-6 py-4 bg-orange-600 text-white text-xs font-black rounded-2xl hover:bg-orange-700 transition-all uppercase tracking-widest shadow-xl shadow-orange-900/20"
        >
          <Plus className="h-4 w-4" />
          Ajouter un Admin
        </button>
      </div>

      {/* Modal d'ajout */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-8">
            <div className="px-8 py-6 bg-[#171717] text-white flex justify-between items-center">
              <div>
                <h2 className="text-xl font-black uppercase tracking-tight">
                  {editingAdminId ? "Modifier l'Administrateur" : "Nouvel Administrateur"}
                </h2>
                <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest mt-1">
                  {editingAdminId ? "Mettez à jour les informations et accès" : "Définissez les accès et privilèges"}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setEditingAdminId(null);
                }}
                className="p-2 hover:bg-white/10 rounded-xl transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Infos de base */}
                <div className="space-y-6">
                  <h3 className="text-sm font-black text-neutral-900 uppercase tracking-widest flex items-center gap-2">
                    <div className="h-1 w-4 bg-orange-500 rounded-full"></div>
                    Informations Générales
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-4 mb-1.5 block">Nom Complet</label>
                      <input
                        type="text"
                        required
                        className="w-full px-5 py-4 bg-neutral-50 border-2 border-neutral-100 rounded-2xl text-sm font-bold text-neutral-900 focus:outline-none focus:border-orange-500 transition-all"
                        placeholder="Ex: Ibrahim Keita"
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-4 mb-1.5 block">Email Professionnel</label>
                      <input
                        type="email"
                        required
                        className="w-full px-5 py-4 bg-neutral-50 border-2 border-neutral-100 rounded-2xl text-sm font-bold text-neutral-900 focus:outline-none focus:border-orange-500 transition-all"
                        placeholder="admin@asika.pro"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                      />
                    </div>

                    <div className="relative">
                      <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-4 mb-1.5 block">
                        Mot de passe {editingAdminId && "(laisser vide pour ne pas changer)"}
                      </label>
                      <input
                        type={showPassword ? "text" : "password"}
                        required={!editingAdminId}
                        className="w-full px-5 py-4 bg-neutral-50 border-2 border-neutral-100 rounded-2xl text-sm font-bold text-neutral-900 focus:outline-none focus:border-orange-500 transition-all"
                        placeholder={editingAdminId ? "Inchangé" : "••••••••"}
                        value={formData.password}
                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-5 top-11 text-neutral-400 hover:text-orange-500"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-4 mb-1.5 block">Type d'accès</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, role: "ADMIN" })}
                          className={`py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                            formData.role === 'ADMIN'
                              ? 'bg-[#171717] text-white border-transparent shadow-lg'
                              : 'bg-white text-neutral-400 border-neutral-100 hover:border-neutral-200'
                          }`}
                        >
                          Simple Admin
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, role: "SUPERADMIN" })}
                          className={`py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                            formData.role === 'SUPERADMIN'
                              ? 'bg-orange-600 text-white border-transparent shadow-lg shadow-orange-900/20'
                              : 'bg-white text-neutral-400 border-neutral-100 hover:border-neutral-200'
                          }`}
                        >
                          Super Admin
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Permissions */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-neutral-900 uppercase tracking-widest flex items-center gap-2">
                      <div className="h-1 w-4 bg-orange-500 rounded-full"></div>
                      Accès aux pages ({formData.permissions.length}/14)
                    </h3>
                    <button
                      type="button"
                      onClick={handleSelectAllPermissions}
                      className="text-[9px] font-black text-orange-600 uppercase tracking-widest hover:underline"
                    >
                      {formData.permissions.length === AVAILABLE_PAGES.length ? "Tout désélectionner" : "Tout sélectionner"}
                    </button>
                  </div>

                  <div className="bg-neutral-50 rounded-3xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto">
                    {AVAILABLE_PAGES.map((page) => (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => handleTogglePermission(page.id)}
                        className={`flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all ${
                          formData.permissions.includes(page.id)
                            ? 'bg-white text-orange-600 shadow-sm ring-1 ring-orange-500/20'
                            : 'text-neutral-500 hover:bg-neutral-100'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-tight">{page.name}</span>
                        {formData.permissions.includes(page.id) && (
                          <div className="h-4 w-4 bg-orange-600 rounded-full flex items-center justify-center">
                            <Check className="h-2.5 w-2.5 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-10 flex gap-4 pt-8 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingAdminId(null);
                  }}
                  className="flex-1 py-4 bg-neutral-100 text-neutral-600 text-xs font-black rounded-2xl hover:bg-neutral-200 transition-all uppercase tracking-widest"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] py-4 bg-[#171717] text-white text-xs font-black rounded-2xl hover:bg-black transition-all uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl"
                >
                  {isSubmitting ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 text-orange-500" />
                      {editingAdminId ? "Enregistrer les modifications" : "Créer le compte Administrateur"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-white p-5 rounded-[2rem] shadow-sm border border-neutral-100">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Rechercher par nom ou email..."
              className="w-full pl-12 pr-4 py-3 text-sm font-medium border-2 border-neutral-50 bg-neutral-50 rounded-2xl text-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="bg-[#171717] p-5 rounded-[2rem] shadow-lg flex items-center justify-between px-8 text-white">
          <div>
            <p className="text-[10px] font-black text-neutral-500 uppercase tracking-widest">Total Admins</p>
            <p className="text-2xl font-black text-white">{admins.length}</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center text-orange-500">
            <ShieldCheck className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Admins Table */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest animate-pulse">Chargement des administrateurs...</div>
        ) : filteredAdmins.length === 0 ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest">Aucun administrateur trouvé</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-8 py-5">Administrateur</th>
                  <th className="px-8 py-5">Contact</th>
                  <th className="px-8 py-5">Rôle</th>
                  <th className="px-8 py-5 text-center">Statut</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredAdmins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-neutral-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center text-lg font-black shadow-sm ${admin.role === 'SUPERADMIN' ? 'bg-black text-orange-500' : 'bg-orange-50 text-orange-600'}`}>
                          <User className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900">{admin.name}</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase mt-0.5">ID: {admin.id.substring(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 text-xs font-bold text-neutral-700">
                        <Mail className="h-3.5 w-3.5 text-orange-600" /> {admin.email}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${admin.role === 'SUPERADMIN' ? 'bg-orange-600 text-white' : 'bg-[#171717] text-white'}`}>
                          {admin.role}
                        </span>
                        <Shield className="h-3 w-3 text-orange-500" />
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <div className="flex justify-center">
                         {admin.status === 'ACTIVE' ? (
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                            <CheckCircle2 className="h-3 w-3" /> Actif
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[9px] font-black uppercase tracking-widest border border-rose-100">
                            <XCircle className="h-3 w-3" /> Inactif
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {processingId === admin.id ? (
                          <RefreshCw className="h-5 w-5 animate-spin text-orange-500" />
                        ) : (
                          <>
                            <button
                              onClick={() => handleEdit(admin)}
                              title="Modifier"
                              className="p-2.5 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all border border-transparent hover:border-orange-100"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleToggleStatus(admin.id, admin.status)}
                              title={admin.status === 'ACTIVE' ? "Désactiver" : "Activer"}
                              className={`p-2.5 rounded-xl transition-all border border-transparent ${
                                admin.status === 'ACTIVE'
                                  ? 'text-neutral-400 hover:text-amber-600 hover:bg-amber-50 hover:border-amber-100'
                                  : 'text-emerald-500 hover:bg-emerald-50 hover:border-emerald-100 font-bold'
                              }`}
                            >
                              <Lock className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(admin.id, admin.name)}
                              title="Supprimer définitivement"
                              className="p-2.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all border border-transparent hover:border-rose-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
