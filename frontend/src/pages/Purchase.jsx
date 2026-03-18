import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { purchaseAPI } from '../lib/api';
import { formatDate, formatCurrency, formatNumber } from '../lib/utils';
import { Plus, Trash2, ShoppingCart, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const UNITS = ['KG', 'LTR', 'PCS', 'MTR', 'SETS'];

const Purchase = () => {
    const [purchases, setPurchases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    
    // Form state
    const [formData, setFormData] = useState({
        material_name: '',
        quantity: '',
        unit: '',
        rate: '',
        supplier: '',
        invoice_number: ''
    });

    useEffect(() => {
        fetchPurchases();
    }, []);

    const fetchPurchases = async () => {
        try {
            setLoading(true);
            const res = await purchaseAPI.getAll();
            setPurchases(res.data);
        } catch (err) {
            toast.error('Failed to load purchases');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.material_name || !formData.quantity || !formData.unit || !formData.rate) {
            toast.error('Please fill all required fields');
            return;
        }

        setSubmitting(true);
        try {
            await purchaseAPI.create({
                ...formData,
                quantity: parseFloat(formData.quantity),
                rate: parseFloat(formData.rate)
            });
            toast.success('Purchase added successfully');
            setDialogOpen(false);
            setFormData({
                material_name: '',
                quantity: '',
                unit: '',
                rate: '',
                supplier: '',
                invoice_number: ''
            });
            fetchPurchases();
        } catch (err) {
            toast.error('Failed to add purchase');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this purchase?')) return;
        
        try {
            await purchaseAPI.delete(id);
            toast.success('Purchase deleted');
            fetchPurchases();
        } catch (err) {
            toast.error('Failed to delete purchase');
        }
    };

    const totalValue = purchases.reduce((sum, p) => sum + (p.total_amount || 0), 0);

    return (
        <div className="space-y-6 animate-fade-in" data-testid="purchase-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <p className="text-muted-foreground">
                        Manage raw material purchases
                    </p>
                </div>
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="font-bold uppercase tracking-wider rounded-sm" data-testid="add-purchase-btn">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Purchase
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-card border-border rounded-sm max-w-md">
                        <DialogHeader>
                            <DialogTitle className="font-display text-xl font-bold tracking-tight uppercase">
                                Add Purchase
                            </DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Material Name *
                                </Label>
                                <Input
                                    value={formData.material_name}
                                    onChange={(e) => setFormData({...formData, material_name: e.target.value})}
                                    placeholder="e.g., Paint Thinner"
                                    className="bg-background border-input rounded-sm"
                                    data-testid="purchase-material-name"
                                />
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                        Quantity *
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={formData.quantity}
                                        onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                                        placeholder="0"
                                        className="bg-background border-input rounded-sm font-mono"
                                        data-testid="purchase-quantity"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                        Unit *
                                    </Label>
                                    <Select 
                                        value={formData.unit} 
                                        onValueChange={(value) => setFormData({...formData, unit: value})}
                                    >
                                        <SelectTrigger className="bg-background border-input rounded-sm" data-testid="purchase-unit">
                                            <SelectValue placeholder="Select" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-card border-border rounded-sm">
                                            {UNITS.map(unit => (
                                                <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Rate (per unit) *
                                </Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={formData.rate}
                                    onChange={(e) => setFormData({...formData, rate: e.target.value})}
                                    placeholder="0.00"
                                    className="bg-background border-input rounded-sm font-mono"
                                    data-testid="purchase-rate"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Supplier
                                </Label>
                                <Input
                                    value={formData.supplier}
                                    onChange={(e) => setFormData({...formData, supplier: e.target.value})}
                                    placeholder="Supplier name"
                                    className="bg-background border-input rounded-sm"
                                    data-testid="purchase-supplier"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Invoice Number
                                </Label>
                                <Input
                                    value={formData.invoice_number}
                                    onChange={(e) => setFormData({...formData, invoice_number: e.target.value})}
                                    placeholder="INV-001"
                                    className="bg-background border-input rounded-sm font-mono"
                                    data-testid="purchase-invoice"
                                />
                            </div>

                            {formData.quantity && formData.rate && (
                                <div className="p-3 bg-secondary/50 rounded-sm border border-border">
                                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                        Total Amount
                                    </p>
                                    <p className="font-display text-2xl font-bold text-primary">
                                        {formatCurrency(parseFloat(formData.quantity) * parseFloat(formData.rate))}
                                    </p>
                                </div>
                            )}

                            <Button 
                                type="submit" 
                                className="w-full font-bold uppercase tracking-wider rounded-sm"
                                disabled={submitting}
                                data-testid="purchase-submit"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Adding...
                                    </>
                                ) : (
                                    'Add Purchase'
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
                                <ShoppingCart className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Items
                                </p>
                                <p className="font-display text-2xl font-bold">{purchases.length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="industrial-card sm:col-span-2">
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-success/10 rounded-sm border border-success/20">
                                <ShoppingCart className="w-5 h-5 text-success" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Value
                                </p>
                                <p className="font-display text-2xl font-bold">{formatCurrency(totalValue)}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Table */}
            <Card className="industrial-card">
                <CardHeader>
                    <CardTitle className="font-display text-xl font-bold tracking-tight uppercase">
                        Purchase History
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        </div>
                    ) : purchases.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                            <AlertCircle className="w-8 h-8 mb-2" />
                            <p>No purchases found</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="data-table" data-testid="purchase-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Material</th>
                                        <th>Qty</th>
                                        <th>Rate</th>
                                        <th>Total</th>
                                        <th>Supplier</th>
                                        <th>Invoice</th>
                                        <th>By</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {purchases.map((purchase) => (
                                        <tr key={purchase.id} data-testid={`purchase-row-${purchase.id}`}>
                                            <td>{formatDate(purchase.purchase_date)}</td>
                                            <td className="font-medium">{purchase.material_name}</td>
                                            <td>{formatNumber(purchase.quantity)} {purchase.unit}</td>
                                            <td>{formatCurrency(purchase.rate)}</td>
                                            <td className="text-primary font-medium">
                                                {formatCurrency(purchase.total_amount)}
                                            </td>
                                            <td>{purchase.supplier || '-'}</td>
                                            <td>{purchase.invoice_number || '-'}</td>
                                            <td className="text-muted-foreground">{purchase.created_by}</td>
                                            <td>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(purchase.id)}
                                                    className="text-muted-foreground hover:text-destructive"
                                                    data-testid={`delete-purchase-${purchase.id}`}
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

export default Purchase;
