import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { productionAPI, brandsAPI, sizesAPI, printingAPI } from '../lib/api';
import { formatDate, formatNumber } from '../lib/utils';
import { Plus, Trash2, Factory, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const Production = () => {
    const [production, setProduction] = useState([]);
    const [brands, setBrands] = useState([]);
    const [sizes, setSizes] = useState([]);
    const [printingJobs, setPrintingJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    
    // Form state
    const [formData, setFormData] = useState({
        brand_id: '',
        size_id: '',
        quantity_produced: '',
        printing_job_id: '',
        notes: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [prodRes, brandsRes, sizesRes, jobsRes] = await Promise.all([
                productionAPI.getAll(),
                brandsAPI.getAll(),
                sizesAPI.getAll(),
                printingAPI.getAll()
            ]);
            setProduction(prodRes.data);
            setBrands(brandsRes.data);
            setSizes(sizesRes.data);
            setPrintingJobs(jobsRes.data.filter(j => j.status === 'completed'));
        } catch (err) {
            toast.error('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.brand_id || !formData.size_id || !formData.quantity_produced) {
            toast.error('Please fill all required fields');
            return;
        }

        setSubmitting(true);
        try {
            const brand = brands.find(b => b.id === formData.brand_id);
            const size = sizes.find(s => s.id === formData.size_id);
            
            await productionAPI.create({
                brand_id: formData.brand_id,
                brand_name: brand?.name || '',
                size_id: formData.size_id,
                size_name: size?.name || '',
                quantity_produced: parseInt(formData.quantity_produced),
                printing_job_id: formData.printing_job_id || null,
                notes: formData.notes || null
            });
            toast.success('Production entry added successfully');
            setDialogOpen(false);
            resetForm();
            fetchData();
        } catch (err) {
            toast.error('Failed to add production entry');
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({
            brand_id: '',
            size_id: '',
            quantity_produced: '',
            printing_job_id: '',
            notes: ''
        });
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this entry?')) return;
        
        try {
            await productionAPI.delete(id);
            toast.success('Entry deleted');
            fetchData();
        } catch (err) {
            toast.error('Failed to delete entry');
        }
    };

    const totalProduced = production.reduce((sum, p) => sum + (p.quantity_produced || 0), 0);

    return (
        <div className="space-y-6 animate-fade-in" data-testid="production-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <p className="text-muted-foreground">
                        Record finished goods production
                    </p>
                </div>
                <Dialog open={dialogOpen} onOpenChange={(open) => {
                    setDialogOpen(open);
                    if (!open) resetForm();
                }}>
                    <DialogTrigger asChild>
                        <Button className="font-bold uppercase tracking-wider rounded-sm" data-testid="add-production-btn">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Production
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-card border-border rounded-sm max-w-md">
                        <DialogHeader>
                            <DialogTitle className="font-display text-xl font-bold tracking-tight uppercase">
                                Add Production Entry
                            </DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Brand *
                                </Label>
                                <Select 
                                    value={formData.brand_id} 
                                    onValueChange={(value) => setFormData({...formData, brand_id: value})}
                                >
                                    <SelectTrigger className="bg-background border-input rounded-sm" data-testid="prod-brand">
                                        <SelectValue placeholder="Select brand" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border rounded-sm max-h-60">
                                        {brands.map(brand => (
                                            <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Size *
                                </Label>
                                <Select 
                                    value={formData.size_id} 
                                    onValueChange={(value) => setFormData({...formData, size_id: value})}
                                >
                                    <SelectTrigger className="bg-background border-input rounded-sm" data-testid="prod-size">
                                        <SelectValue placeholder="Select size" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border rounded-sm">
                                        {sizes.map(size => (
                                            <SelectItem key={size.id} value={size.id}>{size.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Quantity Produced *
                                </Label>
                                <Input
                                    type="number"
                                    value={formData.quantity_produced}
                                    onChange={(e) => setFormData({...formData, quantity_produced: e.target.value})}
                                    placeholder="0"
                                    className="bg-background border-input rounded-sm font-mono"
                                    data-testid="prod-quantity"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    From Printing Job (Optional)
                                </Label>
                                <Select 
                                    value={formData.printing_job_id} 
                                    onValueChange={(value) => setFormData({...formData, printing_job_id: value})}
                                >
                                    <SelectTrigger className="bg-background border-input rounded-sm" data-testid="prod-job">
                                        <SelectValue placeholder="Select job (optional)" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border rounded-sm max-h-60">
                                        <SelectItem value="">None</SelectItem>
                                        {printingJobs.map(job => (
                                            <SelectItem key={job.id} value={job.id}>
                                                {job.job_number} - {job.size_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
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
                                    data-testid="prod-notes"
                                />
                            </div>

                            <Button 
                                type="submit" 
                                className="w-full font-bold uppercase tracking-wider rounded-sm"
                                disabled={submitting}
                                data-testid="submit-production"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Adding...
                                    </>
                                ) : (
                                    'Add Production'
                                )}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card className="industrial-card">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-sm border border-primary/20">
                                <Factory className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Entries
                                </p>
                                <p className="font-display text-2xl font-bold">{production.length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="industrial-card">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-success/10 rounded-sm border border-success/20">
                                <Factory className="w-5 h-5 text-success" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Produced
                                </p>
                                <p className="font-display text-2xl font-bold">{formatNumber(totalProduced)}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Table */}
            <Card className="industrial-card">
                <CardHeader>
                    <CardTitle className="font-display text-xl font-bold tracking-tight uppercase">
                        Production Records
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        </div>
                    ) : production.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                            <AlertCircle className="w-8 h-8 mb-2" />
                            <p>No production records found</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="data-table" data-testid="production-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Brand</th>
                                        <th>Size</th>
                                        <th>Quantity</th>
                                        <th>Job Ref</th>
                                        <th>Notes</th>
                                        <th>By</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {production.map((entry) => (
                                        <tr key={entry.id} data-testid={`prod-row-${entry.id}`}>
                                            <td>{formatDate(entry.production_date)}</td>
                                            <td className="font-medium">{entry.brand_name}</td>
                                            <td>{entry.size_name}</td>
                                            <td className="font-mono text-primary font-medium">
                                                {formatNumber(entry.quantity_produced)}
                                            </td>
                                            <td className="text-muted-foreground">
                                                {entry.printing_job_id ? 'Linked' : '-'}
                                            </td>
                                            <td className="max-w-xs truncate text-muted-foreground">
                                                {entry.notes || '-'}
                                            </td>
                                            <td className="text-muted-foreground">{entry.created_by}</td>
                                            <td>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(entry.id)}
                                                    className="text-muted-foreground hover:text-destructive"
                                                    data-testid={`delete-prod-${entry.id}`}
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

export default Production;
