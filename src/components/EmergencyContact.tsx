import { useState } from "react";
import { supabase } from "@/config/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Phone, User, Plus } from "lucide-react";
import { toast } from "sonner";
import { TABLES } from "@/config/supabase";

export default function EmergencyContact() {
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [loading, setLoading] = useState(false);

    const addContact = async () => {
        if (!name || !phone) {
            toast.error("Please fill in all fields");
            return;
        }

        setLoading(true);
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                toast.error("You must be logged in to add contacts");
                return;
            }

            const { error } = await supabase
                .from(TABLES.EMERGENCY_CONTACTS)
                .insert({
                    user_id: user.id,
                    name,
                    phone_number: phone,
                });

            if (error) throw error;

            toast.success("Contact added successfully");
            setName("");
            setPhone("");
        } catch (error: any) {
            toast.error(error.message || "Failed to add contact");
            console.error("Add contact error:", error);
            toast.error(`Failed to add contact: ${error.message || "Unknown error"}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="shadow-soft">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Phone className="w-6 h-6 text-primary" />
                    Add Emergency Contact
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <div className="relative">
                        <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Contact Name"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    <div className="relative">
                        <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Phone Number"
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            className="pl-9"
                            type="tel"
                        />
                    </div>
                    <Button onClick={addContact} className="w-full" disabled={loading}>
                        <Plus className="w-4 h-4 mr-2" />
                        {loading ? "Saving..." : "Save Contact"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
