import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { printingAPI, brandsAPI, sizesAPI } from '../lib/api';
import { formatDate, formatNumber, getStatusColor } from '../lib/utils';
import { Plus, Trash2, Printer, Loader2, AlertCircle, X } from 'lucide-react';
import { toast } from 'sonner';

const Printing = () => {
    const [jobs, setJobs] = useState([]);
    const [brands, setBrands] = useState([]);
    const [sizes, setSizes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    
    // Form state
    const [formData, setFormData] = useState({
        job_number: '',
        size_id: '',
        size_name: '',
        raw_material_used: '',
        notes: ''
    });
    
    // Brand entries for the job
    const [brandEntries, setBrandEntries] = useState([]);
    const [selectedBrand, setSelectedBrand] = useState('');
    const [bodiesCount, setBodiesCount] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [jobsRes, brandsRes, sizesRes] = await Promise.all([
                printingAPI.getAll(),
                brandsAPI.getAll(),
                sizesAPI.getAll()
            ]);
            setJobs(jobsRes.data);
            setBrands(brandsRes.data);
            setSizes(sizesRes.data);
        } catch (err) {
            toast.error('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const handleAddBrand = () => {
        if (!selectedBrand || !bodiesCount) {
            toast.error('Select a brand and enter bodies count');
            return;
        }
        
        const brand = brands.find(b => b.id === selectedBrand);
        if (!brand) return;
        
        // Check if brand already added
        if (brandEntries.find(e => e.brand_id === selectedBrand)) {
            toast.error('Brand already added');
            return;
        }
        
        setBrandEntries([...brandEntries, {
            brand_id: brand.id,
            brand_name: brand.name,
            bodies_count: parseInt(bodiesCount)
        }]);
        
        setSelectedBrand('');
        setBodiesCount('');
    };

    const handleRemoveBrand = (brandId) => {
        setBrandEntries(brandEntries.filter(e => e.brand_id !== brandId));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.job_number || !formData.size_id || brandEntries.length === 0) {
            toast.error('Please fill all required fields and add at least one brand');
            return;
        }

        setSubmitting(true);
        try {
            const size = sizes.find(s => s.id === formData.size_id);
            await printingAPI.create({
                job_number: formData.job_number,
                size_id: formData.size_id,
                size_name: size?.name || '',
                brands: brandEntries,
                raw_material_used: formData.raw_material_used ? parseFloat(formData.raw_material_used) : 0,
                notes: formData.notes || null
            });
            toast.success('Printing job created successfully');
            setDialogOpen(false);
            resetForm();
            fetchData();
        } catch (err) {
            toast.error('Failed to create job');
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({
            job_number: '',
            size_id: '',
            size_name: '',
            raw_material_used: '',
            notes: ''
        });
        setBrandEntries([]);
        setSelectedBrand('');
        setBodiesCount('');
    };

    const handleStatusChange = async (jobId, newStatus) => {
        try {
            await printingAPI.update(jobId, { status: newStatus });
            toast.success('Status updated');
            fetchData();
        } catch (err) {
            toast.error('Failed to update status');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this job?')) return;
        
        try {
            await printingAPI.delete(id);
            toast.success('Job deleted');
            fetchData();
        } catch (err) {
            toast.error('Failed to delete job');
        }
    };

    const totalBodies = brandEntries.reduce((sum, e) => sum + e.bodies_count, 0);

    return (
        <div className="space-y-6 animate-fade-in" data-testid="printing-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <p className="text-muted-foreground">
                        Manage printing and coating jobs
                    </p>
                </div>
                <Dialog open={dialogOpen} onOpenChange={(open) => {
                    setDialogOpen(open);
                    if (!open) resetForm();
                }}>
                    <DialogTrigger asChild>
                        <Button className="font-bold uppercase tracking-wider rounded-sm" data-testid="add-job-btn">
                            <Plus className="w-4 h-4 mr-2" />
                            New Job
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-card border-border rounded-sm max-w-lg max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="font-display text-xl font-bold tracking-tight uppercase">
                                Create Printing Job
                            </DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                        Job Number *
                                    </Label>
                                    <Input
                                        value={formData.job_number}
                                        onChange={(e) => setFormData({...formData, job_number: e.target.value})}
                                        placeholder="JOB-001"
                                        className="bg-background border-input rounded-sm font-mono"
                                        data-testid="job-number"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                        Container Size *
                                    </Label>
                                    <Select 
                                        value={formData.size_id} 
                                        onValueChange={(value) => setFormData({...formData, size_id: value})}
                                    >
                                        <SelectTrigger className="bg-background border-input rounded-sm" data-testid="job-size">
                                            <SelectValue placeholder="Select size" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-card border-border rounded-sm">
                                            {sizes.map(size => (
                                                <SelectItem key={size.id} value={size.id}>{size.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Brand Selection */}
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Add Brands *
                                </Label>
                                <div className="flex gap-2">
                                    <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                                        <SelectTrigger className="bg-background border-input rounded-sm flex-1" data-testid="brand-select">
                                            <SelectValue placeholder="Select brand" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-card border-border rounded-sm max-h-60">
                                            {brands.map(brand => (
                                                <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        type="number"
                                        value={bodiesCount}
                                        onChange={(e) => setBodiesCount(e.target.value)}
                                        placeholder="Bodies"
                                        className="bg-background border-input rounded-sm w-24 font-mono"
                                        data-testid="bodies-count"
                                    />
                                    <Button 
                                        type="button" 
                                        onClick={handleAddBrand}
                                        className="rounded-sm"
                                        data-testid="add-brand-btn"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>

                            {/* Brand Entries List */}
                            {brandEntries.length > 0 && (
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                        Brands in Job ({brandEntries.length})
                                    </Label>
                                    <div className="border border-border rounded-sm p-2 max-h-40 overflow-y-auto space-y-1">
                                        {brandEntries.map((entry) => (
                                            <div 
                                                key={entry.brand_id}
                                                className="flex items-center justify-between p-2 bg-secondary/50 rounded-sm"
                                            >
                                                <span className="text-sm font-medium">{entry.brand_name}</span>
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className="font-mono">
                                                        {formatNumber(entry.bodies_count)} bodies
                                                    </Badge>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                                        onClick={() => handleRemoveBrand(entry.brand_id)}
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex justify-between text-sm p-2 bg-primary/10 rounded-sm border border-primary/20">
                                        <span className="font-bold uppercase tracking-wider">Total Bodies</span>
                                        <span className="font-mono font-bold text-primary">{formatNumber(totalBodies)}</span>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Raw Material Used (kg)
                                </Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={formData.raw_material_used}
                                    onChange={(e) => setFormData({...formData, raw_material_used: e.target.value})}
                                    placeholder="0"
                                    className="bg-background border-input rounded-sm font-mono"
                                    data-testid="raw-material"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Notes
                                </Label>
                                <Textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                    placeholder="Optional notes..."
                                    className="bg-background border-input rounded-sm"
                                    data-testid="job-notes"
                                />
                            </div>

                            <Button 
                                type="submit" 
                                className="w-full font-bold uppercase tracking-wider rounded-sm"
                                disabled={submitting || brandEntries.length === 0}
                                data-testid="submit-job"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    'Create Job'
                                )}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="industrial-card">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-sm border border-primary/20">
                                <Printer className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Jobs
                                </p>
                                <p className="font-display text-2xl font-bold">{jobs.length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="industrial-card">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-warning/10 rounded-sm border border-warning/20">
                                <Printer className="w-5 h-5 text-warning" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Pending Jobs
                                </p>
                                <p className="font-display text-2xl font-bold">
                                    {jobs.filter(j => j.status === 'pending').length}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="industrial-card">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-success/10 rounded-sm border border-success/20">
                                <Printer className="w-5 h-5 text-success" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Bodies
                                </p>
                                <p className="font-display text-2xl font-bold">
                                    {formatNumber(jobs.reduce((sum, j) => sum + j.total_bodies, 0))}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Table */}
            <Card className="industrial-card">
                <CardHeader>
                    <CardTitle className="font-display text-xl font-bold tracking-tight uppercase">
                        Printing Jobs
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        </div>
                    ) : jobs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                            <AlertCircle className="w-8 h-8 mb-2" />
                            <p>No printing jobs found</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="data-table" data-testid="jobs-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Job #</th>
                                        <th>Size</th>
                                        <th>Brands</th>
                                        <th>Total Bodies</th>
                                        <th>Material Used</th>
                                        <th>Status</th>
                                        <th>By</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {jobs.map((job) => (
                                        <tr key={job.id} data-testid={`job-row-${job.id}`}>
                                            <td>{formatDate(job.job_date)}</td>
                                            <td className="font-medium">{job.job_number}</td>
                                            <td>
                                                <Badge variant="outline">{job.size_name}</Badge>
                                            </td>
                                            <td>
                                                <div className="flex flex-wrap gap-1 max-w-xs">
                                                    {job.brands.slice(0, 3).map((b, i) => (
                                                        <Badge key={i} variant="secondary" className="text-xs">
                                                            {b.brand_name.slice(0, 15)}
                                                        </Badge>
                                                    ))}
                                                    {job.brands.length > 3 && (
                                                        <Badge variant="secondary" className="text-xs">
                                                            +{job.brands.length - 3}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="font-mono">{formatNumber(job.total_bodies)}</td>
                                            <td className="font-mono">{job.raw_material_used} kg</td>
                                            <td>
                                                <Select
                                                    value={job.status}
                                                    onValueChange={(value) => handleStatusChange(job.id, value)}
                                                >
                                                    <SelectTrigger className={`w-32 h-8 text-xs ${getStatusColor(job.status)} rounded-sm`}>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent className="bg-card border-border rounded-sm">
                                                        <SelectItem value="pending">Pending</SelectItem>
                                                        <SelectItem value="in_progress">In Progress</SelectItem>
                                                        <SelectItem value="completed">Completed</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </td>
                                            <td className="text-muted-foreground">{job.created_by}</td>
                                            <td>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(job.id)}
                                                    className="text-muted-foreground hover:text-destructive"
                                                    data-testid={`delete-job-${job.id}`}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default Printing;
