<?php

namespace App\Repositories;

use App\Models\Slot;

class SlotRepository extends BaseRepository
{
    public function __construct(Slot $model)
    {
        parent::__construct($model);
    }
}
