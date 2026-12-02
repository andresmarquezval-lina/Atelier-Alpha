import {
  Backpack,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  Euro,
  FileText,
  GraduationCap,
  HeartHandshake,
  Home,
  IdCard,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Pill,
  Scale,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { VisualIconKey } from '../types/lesson';

interface VisualIconProps {
  iconKey: VisualIconKey | string;
  className?: string;
}

export function VisualIcon({ iconKey, className = 'w-5 h-5' }: VisualIconProps) {
  switch (iconKey) {
    case 'building':
      return <Building2 className={className} aria-hidden="true" />;
    case 'id-card':
      return <IdCard className={className} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={className} aria-hidden="true" />;
    case 'stethoscope':
      return <Stethoscope className={className} aria-hidden="true" />;
    case 'pill':
      return <Pill className={className} aria-hidden="true" />;
    case 'heart-handshake':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'school':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'backpack':
      return <Backpack className={className} aria-hidden="true" />;
    case 'book-open':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'file-text':
      return <FileText className={className} aria-hidden="true" />;
    case 'bus':
      return <Bus className={className} aria-hidden="true" />;
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'scale':
      return <Scale className={className} aria-hidden="true" />;
    case 'users':
      return <Users className={className} aria-hidden="true" />;
    case 'euro':
      return <Euro className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'phone':
      return <Phone className={className} aria-hidden="true" />;
    case 'mail':
      return <Mail className={className} aria-hidden="true" />;
    case 'map-pin':
      return <MapPin className={className} aria-hidden="true" />;
    case 'check-circle':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'message-circle':
    default:
      return <MessageCircle className={className} aria-hidden="true" />;
  }
}
