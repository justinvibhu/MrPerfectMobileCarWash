<?php

namespace App\Repositories;

use App\Models\Service;
use Illuminate\Database\Eloquent\Builder;

class ServiceRepository extends BaseRepository
{
    public function __construct(Service $model)
    {
        parent::__construct($model);
    }

    protected function applySearch(Builder $query, string $search): void
    {
        $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('arabic_name', 'like', "%{$search}%"));
    }
}
