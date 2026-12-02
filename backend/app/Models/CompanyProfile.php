<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanyProfile extends Model
{
    protected $fillable = [
        'legal_name',
        'trade_name',
        'commercial_name',
        'cnpj',
        'state_registration',
        'municipal_registration',
        'phone',
        'whatsapp',
        'commercial_email',
        'financial_email',
        'street',
        'number',
        'complement',
        'neighborhood',
        'city',
        'state',
        'zip_code',
        'country',
        'logo_path',
        'business_segment',
    ];
}
