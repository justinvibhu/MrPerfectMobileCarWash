<?php

namespace App\Repositories;

use App\Models\VehicleCategory;

class VehicleCategoryRepository extends BaseRepository
{
    public function __construct(VehicleCategory $model)
    {
        parent::__construct($model);
    }
}
