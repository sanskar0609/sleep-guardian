import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDashboard } from '../hooks/useDashboard';
import { useResidents } from '../hooks/useResidents';
import { useAuth } from '../hooks/useAuth';
import { personApi } from '../api/personApi';
import PageHeader from '../components/layout/PageHeader';
import ResidentSearch from '../components/residents/ResidentSearch';
import ResidentFilters from '../components/residents/ResidentFilters';
import ResidentTable from '../components/residents/ResidentTable';
import ResidentCard from '../components/residents/ResidentCard';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { Plus, X, UserPlus, Save, AlertTriangle, Fingerprint, RefreshCw, Copy, CheckCircle } from 'lucide-react';

const Residents = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';

  // 1. Fetch live residents data
  const { residents, loading, error, refresh } = useDashboard(10000);

  // 2. Search & filter hooks
  const {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    genderFilter,
    setGenderFilter,
    roomFilter,
    setRoomFilter,
    rooms,
    filteredResidents
  } = useResidents(residents);

  // Unique ID Generator
  const generateUniqueId = () => {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let rand = '';
    for (let i = 0; i < 6; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `RES-${rand}`;
  };

  // 3. Modal management
  const [modalOpen, setModalOpen] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uniqueId, setUniqueId] = useState(generateUniqueId());
  const [copied, setCopied] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'MALE',
    room: '',
    bed: '',
    guardianName: '',
    guardianContact: ''
  });

  const openAddModal = () => {
    setEditingResident(null);
    setUniqueId(generateUniqueId());
    setCopied(false);
    setFormData({
      name: '',
      age: '',
      gender: 'MALE',
      room: '',
      bed: '',
      guardianName: '',
      guardianContact: ''
    });
    setSelectedFiles([]);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (resident) => {
    setEditingResident(resident);
    setUniqueId(resident.id || generateUniqueId());
    setCopied(false);
    setFormData({
      name: resident.name || '',
      age: resident.age || '',
      gender: resident.gender || 'MALE',
      room: resident.room || '',
      bed: resident.bed || '',
      guardianName: resident.guardianName || '',
      guardianContact: resident.guardianContact || ''
    });
    setSelectedFiles([]);
    setFormError('');
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    const target = residents.find(r => r.id === id);
    if (!window.confirm(t('residents.modal.deleteConfirm', { name: target?.name || id }))) {
      return;
    }
    try {
      await personApi.deletePerson(id);
      refresh();
    } catch (err) {
      alert(err.response?.data?.message || t('common.error'));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.age || !formData.room || !formData.bed || !formData.guardianName || !formData.guardianContact) {
      setFormError(t('common.error'));
      return;
    }

    if (isNaN(formData.age) || parseInt(formData.age) < 0 || parseInt(formData.age) > 130) {
      setFormError(t('common.error'));
      return;
    }

    if (!editingResident && selectedFiles.length !== 5) {
      setFormError('Please select exactly 5 face registration photos.');
      return;
    }

    setFormError('');
    setSubmitting(true);

    try {
      const payload = {
        id: uniqueId,
        ...formData,
        age: parseInt(formData.age)
      };

      if (editingResident) {
        await personApi.updatePerson(editingResident.id, payload);
      } else {
        const res = await personApi.createPerson(payload);
        const personId = res.data?.id || uniqueId;

        if (personId && selectedFiles.length > 0) {
          const formDataObj = new FormData();
          selectedFiles.forEach((file) => {
            formDataObj.append('files', file);
          });
          await personApi.registerFaces(personId, formDataObj);
        }
      }
      setModalOpen(false);
      refresh();
    } catch (err) {
      setFormError(err.response?.data?.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && residents.length === 0) {
    return <Loading fullPage />;
  }

  if (error && residents.length === 0) {
    return <ErrorMessage message={error} onRetry={refresh} />;
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <PageHeader
        category={t('residents.category')}
        title={t('residents.title')}
        description={t('residents.subtitle')}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1.5 rounded-xl shadow-xs">
            {residents.length} {t('common.verified')}
          </span>
          {isAdmin && (
            <button
              onClick={openAddModal}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('residents.addResident')}</span>
            </button>
          )}
        </div>
      </PageHeader>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-xs flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <ResidentSearch value={searchTerm} onChange={setSearchTerm} />
        <ResidentFilters
          status={statusFilter}
          onStatusChange={setStatusFilter}
          gender={genderFilter}
          onGenderChange={setGenderFilter}
          room={roomFilter}
          onRoomChange={setRoomFilter}
          rooms={rooms}
        />
      </div>

      {/* Main List */}
      {filteredResidents.length === 0 ? (
        <EmptyState
          title={t('dashboard.noResidentsRegistered')}
          description={t('dashboard.noResidentsDesc')}
        />
      ) : (
        <>
          {/* Table for md and above, Cards for small screens */}
          <div className="hidden md:block">
            <ResidentTable
              residents={filteredResidents}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 md:hidden">
            {filteredResidents.map((res) => (
              <ResidentCard
                key={res.id}
                resident={res}
                onEdit={openEditModal}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs px-4">
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/70">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center shadow-2xs">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {editingResident ? t('residents.modal.editTitle') : t('residents.modal.addTitle')}
                  </h3>
                  <span className="font-mono text-[10px] text-slate-500 block">AI Biometrics Binding</span>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleFormSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {formError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-rose-700 text-xs font-medium">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-600 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {/* Generated Unique ID */}
                  <div className="col-span-2 p-4 bg-blue-50/50 border border-blue-200/80 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center space-x-3">
                      <div className="p-2.5 bg-blue-600 text-white rounded-xl flex-shrink-0 shadow-xs">
                        <Fingerprint className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">{t('residents.modal.uniqueId')}</span>
                          <span className="px-1.5 py-0.2 bg-blue-100 text-blue-700 text-[9px] font-mono font-bold rounded">AI Linked</span>
                        </div>
                        <p className="text-base font-bold font-mono text-blue-900 tracking-wide mt-0.5">{uniqueId}</p>
                      </div>
                    </div>
                    {!editingResident && (
                      <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
                        <button
                          type="button"
                          onClick={() => setUniqueId(generateUniqueId())}
                          className="px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center space-x-1.5 transition shadow-2xs"
                          title="Generate a new Unique ID"
                        >
                          <RefreshCw className="w-3 h-3 text-slate-500" />
                          <span>Generate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(uniqueId);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center space-x-1.5 transition shadow-2xs"
                          title="Copy Unique ID to clipboard"
                        >
                          <Copy className="w-3 h-3 text-slate-500" />
                          <span>{copied ? t('residents.modal.copied') : 'Copy'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Name */}
                  <div className="col-span-2 space-y-1">
                    <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">{t('residents.modal.nameLabel')}</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder={t('residents.modal.namePlaceholder')}
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>

                  {/* Age */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">{t('residents.modal.ageLabel')}</label>
                    <input
                      type="number"
                      required
                      value={formData.age}
                      onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                      placeholder="72"
                      min="0"
                      max="130"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-mono"
                    />
                  </div>

                  {/* Gender */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">{t('residents.modal.genderLabel')}</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  {/* Room */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">{t('residents.modal.roomLabel')}</label>
                    <input
                      type="text"
                      required
                      value={formData.room}
                      onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                      placeholder="101"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-mono"
                    />
                  </div>

                  {/* Bed */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">{t('residents.modal.bedLabel')}</label>
                    <input
                      type="text"
                      required
                      value={formData.bed}
                      onChange={(e) => setFormData({ ...formData, bed: e.target.value })}
                      placeholder="A"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-mono"
                    />
                  </div>

                  {/* Guardian Name */}
                  <div className="col-span-2 space-y-1">
                    <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">{t('residents.modal.guardianLabel')}</label>
                    <input
                      type="text"
                      required
                      value={formData.guardianName}
                      onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                      placeholder="Amit Sharma"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>

                  {/* Guardian Contact */}
                  <div className="col-span-2 space-y-1">
                    <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">{t('residents.modal.guardianContactLabel')}</label>
                    <input
                      type="text"
                      required
                      value={formData.guardianContact}
                      onChange={(e) => setFormData({ ...formData, guardianContact: e.target.value })}
                      placeholder="+919876543210"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-mono"
                    />
                  </div>

                  {/* Face Photo Registration */}
                  {!editingResident && (
                    <div className="col-span-2 space-y-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wide">
                          {t('residents.modal.photosLabel')}
                        </label>
                        <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200/70 px-2 py-0.5 rounded flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-blue-600" />
                          Binding to: {uniqueId}
                        </span>
                      </div>
                      <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl bg-slate-50/60 hover:bg-blue-50/30 transition-all cursor-pointer relative">
                        <div className="space-y-1 text-center pointer-events-none">
                          <Fingerprint className="mx-auto h-8 w-8 text-blue-500" />
                          <div className="flex text-xs text-slate-700 justify-center">
                            <span className="font-bold text-blue-600 hover:text-blue-700 underline underline-offset-2">Click to select face images</span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">PNG, JPG, JPEG (Select 5 angles)</p>
                        </div>
                        <input
                          id="face-photos"
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={(e) => {
                            const files = Array.from(e.target.files);
                            setSelectedFiles(files);
                            if (!uniqueId) setUniqueId(generateUniqueId());
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>

                      {selectedFiles.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                            <span>Selected ({selectedFiles.length} of 5)</span>
                            {selectedFiles.length !== 5 && (
                              <span className="text-rose-600 font-bold flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> Exactly 5 required
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-5 gap-2 mt-1.5">
                            {selectedFiles.map((file, idx) => {
                              const url = URL.createObjectURL(file);
                              return (
                                <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-2xs group">
                                  <img src={url} alt={`preview ${idx}`} className="w-full h-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const files = selectedFiles.filter((_, i) => i !== idx);
                                      setSelectedFiles(files);
                                    }}
                                    className="absolute top-1 right-1 p-0.5 bg-slate-900/80 rounded-full text-white hover:bg-rose-600 transition"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl text-xs uppercase tracking-wider bg-white hover:bg-slate-100 transition shadow-xs"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center space-x-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-xs disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? t('residents.modal.saving')
                      : editingResident
                      ? t('residents.modal.updateBtn')
                      : t('residents.modal.saveBtn')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Residents;
