
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { CalendarDays, FileText, Gavel, Users, Plus, Search, Filter } from 'lucide-react';
// Using type-only imports for better TypeScript compliance
import type { 
  Dispute, 
  Hearing, 
  Document, 
  Decision,
  CreateDisputeInput,
  CreateHearingInput,
  CreateDecisionInput,
  DisputeStatus,
  HearingStatus,
  DecisionType 
} from '../../server/src/schema';

function App() {
  // Main data states with proper typing
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);
  const [hearings, setHearings] = useState<Hearing[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  
  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingDispute, setIsCreatingDispute] = useState(false);
  const [isCreatingHearing, setIsCreatingHearing] = useState(false);
  const [isCreatingDecision, setIsCreatingDecision] = useState(false);
  
  // Filter and search states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<DisputeStatus | 'all'>('all');
  
  // Dialog states
  const [isDisputeDialogOpen, setIsDisputeDialogOpen] = useState(false);
  const [isHearingDialogOpen, setIsHearingDialogOpen] = useState(false);
  const [isDecisionDialogOpen, setIsDecisionDialogOpen] = useState(false);

  // Form states with proper typing for nullable fields
  const [disputeForm, setDisputeForm] = useState<CreateDisputeInput>({
    title: '',
    description: '',
    applicant_name: '',
    applicant_contact: '',
    respondent_name: '',
    respondent_contact: null
  });

  const [hearingForm, setHearingForm] = useState<CreateHearingInput>({
    dispute_id: 0,
    hearing_date: new Date(),
    location: '',
    agenda: ''
  });

  const [decisionForm, setDecisionForm] = useState<CreateDecisionInput>({
    dispute_id: 0,
    decision_type: 'granted',
    decision_content: '',
    reasoning: '',
    decided_by: '',
    decision_date: new Date()
  });

  // Load disputes on mount
  const loadDisputes = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await trpc.getDisputes.query();
      setDisputes(result);
    } catch (error) {
      console.error('Failed to load disputes:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  // Load related data when dispute is selected
  const loadDisputeDetails = useCallback(async (disputeId: number) => {
    try {
      const [hearingsResult, documentsResult, decisionsResult] = await Promise.all([
        trpc.getHearingsByDispute.query({ disputeId }),
        trpc.getDocumentsByDispute.query({ disputeId }),
        trpc.getDecisionsByDispute.query({ disputeId })
      ]);
      setHearings(hearingsResult);
      setDocuments(documentsResult);
      setDecisions(decisionsResult);
    } catch (error) {
      console.error('Failed to load dispute details:', error);
    }
  }, []);

  // Handle dispute selection
  const handleDisputeSelect = useCallback((dispute: Dispute) => {
    setSelectedDispute(dispute);
    loadDisputeDetails(dispute.id);
  }, [loadDisputeDetails]);

  // Create new dispute
  const handleCreateDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingDispute(true);
    try {
      const newDispute = await trpc.createDispute.mutate(disputeForm);
      setDisputes((prev: Dispute[]) => [newDispute, ...prev]);
      setDisputeForm({
        title: '',
        description: '',
        applicant_name: '',
        applicant_contact: '',
        respondent_name: '',
        respondent_contact: null
      });
      setIsDisputeDialogOpen(false);
      handleDisputeSelect(newDispute);
    } catch (error) {
      console.error('Failed to create dispute:', error);
    } finally {
      setIsCreatingDispute(false);
    }
  };

  // Create new hearing
  const handleCreateHearing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispute) return;
    
    setIsCreatingHearing(true);
    try {
      const hearingData = { ...hearingForm, dispute_id: selectedDispute.id };
      const newHearing = await trpc.createHearing.mutate(hearingData);
      setHearings((prev: Hearing[]) => [...prev, newHearing]);
      setHearingForm({
        dispute_id: 0,
        hearing_date: new Date(),
        location: '',
        agenda: ''
      });
      setIsHearingDialogOpen(false);
    } catch (error) {
      console.error('Failed to create hearing:', error);
    } finally {
      setIsCreatingHearing(false);
    }
  };

  // Create new decision
  const handleCreateDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispute) return;
    
    setIsCreatingDecision(true);
    try {
      const decisionData = { ...decisionForm, dispute_id: selectedDispute.id };
      const newDecision = await trpc.createDecision.mutate(decisionData);
      setDecisions((prev: Decision[]) => [...prev, newDecision]);
      setDecisionForm({
        dispute_id: 0,
        decision_type: 'granted',
        decision_content: '',
        reasoning: '',
        decided_by: '',
        decision_date: new Date()
      });
      setIsDecisionDialogOpen(false);
    } catch (error) {
      console.error('Failed to create decision:', error);
    } finally {
      setIsCreatingDecision(false);
    }
  };

  // Filter disputes based on search and status
  const filteredDisputes = disputes.filter((dispute: Dispute) => {
    const matchesSearch = dispute.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         dispute.case_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         dispute.applicant_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || dispute.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Get status badge color
  const getStatusColor = (status: DisputeStatus | HearingStatus) => {
    switch (status) {
      case 'registered': return 'bg-blue-100 text-blue-800';
      case 'scheduled': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-orange-100 text-orange-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'postponed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDecisionTypeColor = (type: DecisionType) => {
    switch (type) {
      case 'granted': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'partially_granted': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Gavel className="h-6 w-6" />
              Sistem Manajemen Kasus Komisi Informasi
            </h1>
            <p className="text-gray-600 mt-1">Kelola seluruh proses persidangan sengketa informasi</p>
          </div>
          <Dialog open={isDisputeDialogOpen} onOpenChange={setIsDisputeDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Daftarkan Sengketa Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Daftarkan Sengketa Baru</DialogTitle>
                <DialogDescription>
                  Masukkan informasi lengkap untuk mendaftarkan sengketa informasi baru
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateDispute} className="space-y-4">
                <div>
                  <Label htmlFor="title">Judul Sengketa</Label>
                  <Input
                    id="title"
                    value={disputeForm.title}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setDisputeForm((prev: CreateDisputeInput) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="Masukkan judul sengketa"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea
                    id="description"
                    value={disputeForm.description}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setDisputeForm((prev: CreateDisputeInput) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Deskripsi detail sengketa"
                    rows={3}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="applicant_name">Nama Pemohon</Label>
                    <Input
                      id="applicant_name"
                      value={disputeForm.applicant_name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setDisputeForm((prev: CreateDisputeInput) => ({ ...prev, applicant_name: e.target.value }))
                      }
                      placeholder="Nama lengkap pemohon"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="applicant_contact">Kontak Pemohon</Label>
                    <Input
                      id="applicant_contact"
                      value={disputeForm.applicant_contact}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setDisputeForm((prev: CreateDisputeInput) => ({ ...prev, applicant_contact: e.target.value }))
                      }
                      placeholder="Email/telepon pemohon"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="respondent_name">Nama Termohon</Label>
                    <Input
                      id="respondent_name"
                      value={disputeForm.respondent_name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setDisputeForm((prev: CreateDisputeInput) => ({ ...prev, respondent_name: e.target.value }))
                      }
                      placeholder="Nama lengkap termohon"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="respondent_contact">Kontak Termohon</Label>
                    <Input
                      id="respondent_contact"
                      value={disputeForm.respondent_contact || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setDisputeForm((prev: CreateDisputeInput) => ({ 
                          ...prev, 
                          respondent_contact: e.target.value || null 
                        }))
                      }
                      placeholder="Email/telepon termohon (opsional)"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDisputeDialogOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit" disabled={isCreatingDispute}>
                    {isCreatingDispute ? 'Mendaftarkan...' : 'Daftarkan Sengketa'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className="flex h-[calc(100vh-120px)]">
        {/* Left Sidebar - Dispute List */}
        <div className="w-1/3 border-r border-gray-200 bg-white overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  value={searchTerm}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                  placeholder="Cari sengketa..."
                  className="pl-10"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <Select value={statusFilter} onValueChange={(value: string) => setStatusFilter(value as DisputeStatus | 'all')}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Status</SelectItem>
                    <SelectItem value="registered">Terdaftar</SelectItem>
                    <SelectItem value="scheduled">Terjadwal</SelectItem>
                    <SelectItem value="in_progress">Berlangsung</SelectItem>
                    <SelectItem value="completed">Selesai</SelectItem>
                    <SelectItem value="cancelled">Dibatalkan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-center text-gray-500">Memuat sengketa...</div>
            ) : filteredDisputes.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                {searchTerm || statusFilter !== 'all' ? 'Tidak ada sengketa yang sesuai filter' : 'Belum ada sengketa terdaftar'}
              </div>
            ) : (
              <div className="space-y-2 p-4">
                {filteredDisputes.map((dispute: Dispute) => (
                  <Card 
                    key={dispute.id} 
                    className={`cursor-pointer transition-colors hover:bg-gray-50 ${
                      selectedDispute?.id === dispute.id ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => handleDisputeSelect(dispute)}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <Badge className={`text-xs ${getStatusColor(dispute.status)}`}>
                          {dispute.status === 'registered' && 'Terdaftar'}
                          {dispute.status === 'scheduled' && 'Terjadwal'}
                          {dispute.status === 'in_progress' && 'Berlangsung'}
                          {dispute.status === 'completed' && 'Selesai'}
                          {dispute.status === 'cancelled' && 'Dibatalkan'}
                        </Badge>
                        <span className="text-xs text-gray-500">{dispute.case_number}</span>
                      </div>
                      <h3 className="font-semibold text-sm mb-1 line-clamp-2">{dispute.title}</h3>
                      <p className="text-xs text-gray-600 mb-2">{dispute.applicant_name} vs {dispute.respondent_name}</p>
                      <p className="text-xs text-gray-500">
                        Didaftarkan: {dispute.registered_date.toLocaleDateString('id-ID')}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 bg-white overflow-hidden">
          {selectedDispute ? (
            <div className="h-full flex flex-col">
              <div className="p-6 border-b border-gray-200">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 mb-1">{selectedDispute.title}</h2>
                    <p className="text-gray-600 mb-2">{selectedDispute.description}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>Kasus: {selectedDispute.case_number}</span>
                      <Badge className={`${getStatusColor(selectedDispute.status)}`}>
                        {selectedDispute.status === 'registered' && 'Terdaftar'}
                        {selectedDispute.status === 'scheduled' && 'Terjadwal'}
                        {selectedDispute.status === 'in_progress' && 'Berlangsung'}
                        {selectedDispute.status === 'completed' && 'Selesai'}
                        {selectedDispute.status === 'cancelled' && 'Dibatalkan'}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right text-sm text-gray-500">
                    <div>Pemohon: {selectedDispute.applicant_name}</div>
                    <div>Termohon: {selectedDispute.respondent_name}</div>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-hidden">
                <Tabs defaultValue="hearings" className="h-full flex flex-col">
                  <TabsList className="grid w-full grid-cols-4 mx-6 mt-4">
                    <TabsTrigger value="hearings" className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      Sidang ({hearings.length})
                    </TabsTrigger>
                    <TabsTrigger value="documents" className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Dokumen ({documents.length})
                    </TabsTrigger>
                    <TabsTrigger value="decisions" className="flex items-center gap-2">
                      <Gavel className="h-4 w-4" />
                      Putusan ({decisions.length})
                    </TabsTrigger>
                    <TabsTrigger value="info" className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Info Pihak
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="hearings" className="flex-1 overflow-y-auto p-6 pt-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold">Daftar Sidang</h3>
                      <Dialog open={isHearingDialogOpen} onOpenChange={setIsHearingDialogOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm" className="flex items-center gap-2">
                            <Plus className="h-4 w-4" />
                            Jadwalkan Sidang
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Jadwalkan Sidang Baru</DialogTitle>
                            <DialogDescription>
                              Buat jadwal sidang untuk sengketa {selectedDispute.case_number}
                            </DialogDescription>
                          </DialogHeader>
                          <form onSubmit={handleCreateHearing} className="space-y-4">
                            <div>
                              <Label htmlFor="hearing_date">Tanggal Sidang</Label>
                              <Input
                                id="hearing_date"
                                type="datetime-local"
                                value={hearingForm.hearing_date.toISOString().slice(0, -8)}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                  setHearingForm((prev: CreateHearingInput) => ({ 
                                    ...prev, 
                                    hearing_date: new Date(e.target.value) 
                                  }))
                                }
                                required
                              />
                            </div>
                            <div>
                              <Label htmlFor="location">Lokasi</Label>
                              <Input
                                id="location"
                                value={hearingForm.location}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                  setHearingForm((prev: CreateHearingInput) => ({ ...prev, location: e.target.value }))
                                }
                                placeholder="Ruang sidang atau lokasi"
                                required
                              />
                            </div>
                            <div>
                              <Label htmlFor="agenda">Agenda</Label>
                              <Textarea
                                id="agenda"
                                value={hearingForm.agenda}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                  setHearingForm((prev: CreateHearingInput) => ({ ...prev, agenda: e.target.value }))
                                }
                                placeholder="Agenda atau rencana sidang"
                                rows={3}
                                required
                              />
                            </div>
                            <div className="flex justify-end gap-2 pt-4">
                              <Button type="button" variant="outline" onClick={() => setIsHearingDialogOpen(false)}>
                                Batal
                              </Button>
                              <Button type="submit" disabled={isCreatingHearing}>
                                {isCreatingHearing ? 'Menjadwalkan...' : 'Jadwalkan Sidang'}
                              </Button>
                            </div>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>
                    
                    {hearings.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        Belum ada sidang dijadwalkan untuk sengketa ini
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {hearings.map((hearing: Hearing) => (
                          <Card key={hearing.id}>
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-2">
                                <Badge className={`${getStatusColor(hearing.status)}`}>
                                  {hearing.status === 'scheduled' && 'Terjadwal'}
                                  {hearing.status === 'in_progress' && 'Berlangsung'}
                                  {hearing.status === 'completed' && 'Selesai'}
                                  {hearing.status === 'postponed' && 'Ditunda'}
                                  {hearing.status === 'cancelled' && 'Dibatalkan'}
                                </Badge>
                                <span className="text-sm text-gray-500">
                                  {hearing.hearing_date.toLocaleDateString('id-ID', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </span>
                              </div>
                              <div className="mb-2">
                                <strong>Lokasi:</strong> {hearing.location}
                              </div>
                              <div className="text-sm text-gray-600">
                                <strong>Agenda:</strong> {hearing.agenda}
                              </div>
                              {hearing.notes && (
                                <div className="mt-2 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                  <strong>Catatan:</strong> {hearing.notes}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="documents" className="flex-1 overflow-y-auto p-6 pt-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold">Dokumen Sengketa</h3>
                      <Button size="sm" className="flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        Upload Dokumen
                      </Button>
                    </div>
                    
                    {documents.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        Belum ada dokumen diunggah untuk sengketa ini
                        <div className="text-sm mt-2">
                          Dokumen dapat berupa aplikasi, bukti, tanggapan, atau dokumen lainnya
                        </div>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {documents.map((document: Document) => (
                          <Card key={document.id}>
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <FileText className="h-4 w-4 text-blue-500" />
                                    <strong className="text-sm">{document.title}</strong>
                                    <Badge variant="outline" className="text-xs">
                                      {document.document_type}
                                    </Badge>
                                  </div>
                                  {document.description && (
                                    <p className="text-sm text-gray-600 mb-2">{document.description}</p>
                                  )}
                                  <div className="text-xs text-gray-500">
                                    <span>Diunggah oleh: {document.uploaded_by}</span>
                                    <span className="ml-4">Tanggal: {document.created_at.toLocaleDateString('id-ID')}</span>
                                    <span className="ml-4">Ukuran: {(document.file_size / 1024).toFixed(1)} KB</span>
                                  </div>
                                </div>
                                <Button variant="outline" size="sm">
                                  Unduh
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="decisions" className="flex-1 overflow-y-auto p-6 pt-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold">Putusan Sidang</h3>
                      <Dialog open={isDecisionDialogOpen} onOpenChange={setIsDecisionDialogOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm" className="flex items-center gap-2">
                            <Plus className="h-4 w-4" />
                            Buat Putusan
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Buat Putusan Sidang</DialogTitle>
                            <DialogDescription>
                              Buat putusan untuk sengketa {selectedDispute.case_number}
                            </DialogDescription>
                          </DialogHeader>
                          <form onSubmit={handleCreateDecision} className="space-y-4">
                            <div>
                              <Label htmlFor="decision_type">Jenis Putusan</Label>
                              <Select 
                                value={decisionForm.decision_type} 
                                onValueChange={(value: DecisionType) =>
                                  setDecisionForm((prev: CreateDecisionInput) => ({ ...prev, decision_type: value }))
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="granted">Dikabulkan</SelectItem>
                                  <SelectItem value="rejected">Ditolak</SelectItem>
                                  <SelectItem value="partially_granted">Dikabulkan Sebagian</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <Label htmlFor="decision_content">Isi Putusan</Label>
                              <Textarea
                                id="decision_content"
                                value={decisionForm.decision_content}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                  setDecisionForm((prev: CreateDecisionInput) => ({ ...prev, decision_content: e.target.value }))
                                }
                                placeholder="Uraian lengkap putusan"
                                rows={4}
                                required
                              />
                            </div>
                            <div>
                              <Label htmlFor="reasoning">Pertimbangan</Label>
                              <Textarea
                                id="reasoning"
                                value={decisionForm.reasoning}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                  setDecisionForm((prev: CreateDecisionInput) => ({ ...prev, reasoning: e.target.value }))
                                }
                                placeholder="Alasan dan pertimbangan hukum"
                                rows={4}
                                required
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Label htmlFor="decided_by">Diputus Oleh</Label>
                                <Input
                                  id="decided_by"
                                  value={decisionForm.decided_by}
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                    setDecisionForm((prev: CreateDecisionInput) => ({ ...prev, decided_by: e.target.value }))
                                  }
                                  placeholder="Nama hakim/komisioner"
                                  required
                                />
                              </div>
                              <div>
                                <Label htmlFor="decision_date">Tanggal Putusan</Label>
                                <Input
                                  id="decision_date"
                                  type="date"
                                  value={decisionForm.decision_date.toISOString().split('T')[0]}
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                    setDecisionForm((prev: CreateDecisionInput) => ({ 
                                      ...prev, 
                                      decision_date: new Date(e.target.value) 
                                    }))
                                  }
                                  required
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-4">
                              <Button type="button" variant="outline" onClick={() => setIsDecisionDialogOpen(false)}>
                                Batal
                              </Button>
                              <Button type="submit" disabled={isCreatingDecision}>
                                {isCreatingDecision ? 'Menyimpan...' : 'Simpan Putusan'}
                              </Button>
                            </div>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>
                    
                    {decisions.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        Belum ada putusan dibuat untuk sengketa ini
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {decisions.map((decision: Decision) => (
                          <Card key={decision.id}>
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2">
                                  <Badge className={`${getDecisionTypeColor(decision.decision_type)}`}>
                                    {decision.decision_type === 'granted' && 'Dikabulkan'}
                                    {decision.decision_type === 'rejected' && 'Ditolak'}
                                    {decision.decision_type === 'partially_granted' && 'Dikabulkan Sebagian'}
                                  </Badge>
                                  <span className="text-sm text-gray-600">
                                    {decision.decision_number}
                                  </span>
                                </div>
                                <span className="text-sm text-gray-500">
                                  {decision.decision_date.toLocaleDateString('id-ID')}
                                </span>
                              </div>
                              <div className="mb-3">
                                <h4 className="font-semibold text-sm mb-2">Isi Putusan:</h4>
                                <p className="text-sm text-gray-700">{decision.decision_content}</p>
                              </div>
                              <div className="mb-3">
                                <h4 className="font-semibold text-sm mb-2">Pertimbangan:</h4>
                                <p className="text-sm text-gray-700">{decision.reasoning}</p>
                              </div>
                              <div className="text-xs text-gray-500 flex justify-between">
                                <span>Diputus oleh: {decision.decided_by}</span>
                                <Badge variant="outline" className="text-xs">
                                  {decision.status === 'draft' && 'Draft'}
                                  {decision.status === 'final' && 'Final'}
                                  {decision.status === 'appealed' && 'Dibanding'}
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="info" className="flex-1 overflow-y-auto p-6 pt-4">
                    <h3 className="text-lg font-semibold mb-4">Informasi Para Pihak</h3>
                    <div className="grid gap-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Pemohon</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div><strong>Nama:</strong> {selectedDispute.applicant_name}</div>
                            <div><strong>Kontak:</strong> {selectedDispute.applicant_contact}</div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Termohon</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div><strong>Nama:</strong> {selectedDispute.respondent_name}</div>
                            <div><strong>Kontak:</strong> {selectedDispute.respondent_contact || 'Tidak tersedia'}</div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Informasi Sengketa</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div><strong>Nomor Kasus:</strong> {selectedDispute.case_number}</div>
                            <div><strong>Tanggal Daftar:</strong> {selectedDispute.registered_date.toLocaleDateString('id-ID')}</div>
                            <div><strong>Status:</strong> 
                              <Badge className={`ml-2 ${getStatusColor(selectedDispute.status)}`}>
                                {selectedDispute.status === 'registered' && 'Terdaftar'}
                                {selectedDispute.status === 'scheduled' && 'Terjadwal'}
                                {selectedDispute.status === 'in_progress' && 'Berlangsung'}
                                {selectedDispute.status === 'completed' && 'Selesai'}
                                {selectedDispute.status === 'cancelled' && 'Dibatalkan'}
                              </Badge>
                            </div>
                            <div><strong>Terakhir Diperbarui:</strong> {selectedDispute.updated_at.toLocaleDateString('id-ID')}</div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Gavel className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-semibold mb-2">Pilih Sengketa</h3>
                <p>Pilih sengketa dari daftar di sebelah kiri untuk melihat detail dan mengelola proses persidangan</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
